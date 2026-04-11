import torch
import triton
import triton.language as tl

def get_h100_autotune_configs():
    return [
        triton.Config({'BLOCK_SIZE': 128}, num_warps=4, num_stages=3),
        triton.Config({'BLOCK_SIZE': 128}, num_warps=4, num_stages=4),
        triton.Config({'BLOCK_SIZE': 128}, num_warps=8, num_stages=4),
        triton.Config({'BLOCK_SIZE': 256}, num_warps=4, num_stages=4),
        triton.Config({'BLOCK_SIZE': 256}, num_warps=8, num_stages=4),
        triton.Config({'BLOCK_SIZE': 256}, num_warps=8, num_stages=5),
        triton.Config({'BLOCK_SIZE': 512}, num_warps=8, num_stages=4),
        triton.Config({'BLOCK_SIZE': 512}, num_warps=8, num_stages=5),
        triton.Config({'BLOCK_SIZE': 1024}, num_warps=8, num_stages=5),
    ]

@triton.autotune(configs=get_h100_autotune_configs(), key=['N_spec'])
@triton.jit
def fused_physics_fwd_kernel(
    wave_rest_ptr, z_ptr, flux_rest_ptr,
    filt_wave_ptr, filt_weight_ptr, offsets_ptr,
    output_ptr,
    stride_fb, stride_fs,
    stride_out_b, stride_out_f,
    N_spec: tl.constexpr, BLOCK_SIZE: tl.constexpr
):
    pid_b = tl.program_id(0)
    pid_f = tl.program_id(1)
    
    z_val = tl.load(z_ptr + pid_b)
    one_plus_z = 1.0 + z_val
    L_LIMIT = 912.0
    L_ALPHA = 1216.0
    A = 0.0036
    GAMMA = 3.46
    tau_eff = A * tl.exp(GAMMA * tl.log(one_plus_z))
    forest_trans = tl.exp(-tau_eff)

    start = tl.load(offsets_ptr + pid_f)
    end = tl.load(offsets_ptr + pid_f + 1)
    n_pts = end - start
    flux_base = flux_rest_ptr + pid_b * stride_fb
    acc = tl.zeros([BLOCK_SIZE], dtype=tl.float64)
    offs_k = tl.arange(0, BLOCK_SIZE)

    for k in range(0, n_pts, BLOCK_SIZE):
        mask = (k + offs_k) < n_pts
        fw = tl.load(filt_wave_ptr + start + k + offs_k, mask=mask, other=0.0)
        weight = tl.load(filt_weight_ptr + start + k + offs_k, mask=mask, other=0.0)
        target_rest = fw / one_plus_z
        low = tl.zeros([BLOCK_SIZE], dtype=tl.int32)
        high = tl.full([BLOCK_SIZE], N_spec - 2, dtype=tl.int32)
        
        for _ in range(16):
            mid = (low + high) // 2
            mid_val = tl.load(wave_rest_ptr + mid, mask=mask, other=0.0)
            low = tl.where(mid_val < target_rest, mid + 1, low)
            high = tl.where(mid_val < target_rest, high, mid - 1)
            
        idx = low - 1
        idx = tl.maximum(0, tl.minimum(idx, N_spec - 2))

        w0_rest = tl.load(wave_rest_ptr + idx, mask=mask, other=0.0)
        w1_rest = tl.load(wave_rest_ptr + idx + 1, mask=mask, other=0.0)
        f0_raw = tl.load(flux_base + idx, mask=mask, other=0.0)
        f1_raw = tl.load(flux_base + idx + 1, mask=mask, other=0.0)
        
        t0 = 1.0
        t0 = tl.where(w0_rest <= L_ALPHA, forest_trans, t0)
        t0 = tl.where(w0_rest < L_LIMIT, 0.0, t0)
        t1 = 1.0
        t1 = tl.where(w1_rest <= L_ALPHA, forest_trans, t1)
        t1 = tl.where(w1_rest < L_LIMIT, 0.0, t1)
        
        y0 = f0_raw * t0
        y1 = f1_raw * t1
        
        x0 = w0_rest * one_plus_z
        x1 = w1_rest * one_plus_z
        denom = x1 - x0
        slope = tl.where(denom == 0.0, 0.0, (y1 - y0) / denom)
        val = y0 + slope * (fw - x0)
        
        w_min = tl.load(wave_rest_ptr + 0)
        f_min = tl.load(flux_base + 0)
        if w_min <= L_ALPHA: f_min *= forest_trans
        f_min = tl.zeros([BLOCK_SIZE], dtype=tl.float64)
            
        w_max = tl.load(wave_rest_ptr + N_spec - 1)
        f_max = tl.load(flux_base + N_spec - 1)
        if w_max <= L_ALPHA: f_max *= forest_trans
        
        val = tl.where(target_rest < w_min, f_min, val)
        val = tl.where(target_rest > w_max, f_max, val)
        acc += val * weight

    tl.store(output_ptr + pid_b * stride_out_b + pid_f * stride_out_f, tl.sum(acc))

@triton.autotune(configs=get_h100_autotune_configs(), key=['N_spec'])
@triton.jit
def fused_physics_bwd_kernel(
    grad_output_ptr, grad_z_ptr, grad_flux_ptr,
    wave_rest_ptr, z_ptr, flux_rest_ptr,
    filt_wave_ptr, filt_weight_ptr, offsets_ptr,
    stride_go_b, stride_go_f, stride_fb, stride_fs,
    N_spec: tl.constexpr, BLOCK_SIZE: tl.constexpr
):
    pid_b = tl.program_id(0)
    pid_f = tl.program_id(1)

    grad_L = tl.load(grad_output_ptr + pid_b * stride_go_b + pid_f * stride_go_f)
    if grad_L == 0.0: return

    z_val = tl.load(z_ptr + pid_b)
    one_plus_z = 1.0 + z_val
    L_LIMIT = 912.0
    L_ALPHA = 1216.0
    A = 0.0036
    GAMMA = 3.46
    
    log_1pz = tl.log(one_plus_z)
    tau_eff = A * tl.exp(GAMMA * log_1pz)
    forest_trans = tl.exp(-tau_eff)
    dtrans_dz = -forest_trans * (tau_eff * GAMMA / one_plus_z)

    flux_base = flux_rest_ptr + pid_b * stride_fb
    grad_f_base = grad_flux_ptr + pid_b * stride_fb
    
    start = tl.load(offsets_ptr + pid_f)
    n_pts = tl.load(offsets_ptr + pid_f + 1) - start
    
    acc_grad_z = tl.zeros([BLOCK_SIZE], dtype=tl.float64)
    offs_k = tl.arange(0, BLOCK_SIZE)

    for k in range(0, n_pts, BLOCK_SIZE):
        mask = (k + offs_k) < n_pts
        fw = tl.load(filt_wave_ptr + start + k + offs_k, mask=mask, other=0.0)
        w_eff = tl.load(filt_weight_ptr + start + k + offs_k, mask=mask, other=0.0)
        grad_point = grad_L * w_eff 

        target_rest = fw / one_plus_z
        low = tl.zeros([BLOCK_SIZE], dtype=tl.int32)
        high = tl.full([BLOCK_SIZE], N_spec - 2, dtype=tl.int32)
        for _ in range(16):
            mid = (low + high) // 2
            mid_val = tl.load(wave_rest_ptr + mid, mask=mask, other=0.0)
            low = tl.where(mid_val < target_rest, mid + 1, low)
            high = tl.where(mid_val < target_rest, high, mid - 1)
        idx = low - 1
        idx = tl.maximum(0, tl.minimum(idx, N_spec - 2))

        w0_r = tl.load(wave_rest_ptr + idx, mask=mask, other=0.0)
        w1_r = tl.load(wave_rest_ptr + idx + 1, mask=mask, other=0.0)
        f0_raw = tl.load(flux_base + idx, mask=mask, other=0.0)
        f1_raw = tl.load(flux_base + idx + 1, mask=mask, other=0.0)

        t0, dt0_dz = 1.0, 0.0
        if 1: 
            is_for = (w0_r <= L_ALPHA) & (w0_r >= L_LIMIT)
            is_lim = (w0_r < L_LIMIT)
            t0 = tl.where(is_for, forest_trans, t0)
            t0 = tl.where(is_lim, 0.0, t0)
            dt0_dz = tl.where(is_for, dtrans_dz, 0.0)

        t1, dt1_dz = 1.0, 0.0
        if 1:
            is_for = (w1_r <= L_ALPHA) & (w1_r >= L_LIMIT)
            is_lim = (w1_r < L_LIMIT)
            t1 = tl.where(is_for, forest_trans, t1)
            t1 = tl.where(is_lim, 0.0, t1)
            dt1_dz = tl.where(is_for, dtrans_dz, 0.0)

        y0 = f0_raw * t0
        y1 = f1_raw * t1
        
        x0 = w0_r * one_plus_z
        x1 = w1_r * one_plus_z
        denom = x1 - x0
        safe_denom = tl.where(denom == 0.0, 1.0, denom)
        u = (fw - x0) / safe_denom

        grad_y0 = grad_point * (1.0 - u)
        grad_y1 = grad_point * u
        
        tl.atomic_add(grad_f_base + idx, grad_y0 * t0, mask=mask)
        tl.atomic_add(grad_f_base + idx + 1, grad_y1 * t1, mask=mask)

        slope = (y1 - y0) / safe_denom
        dz_geom = slope * ((u - 1.0) * w0_r - u * w1_r)
        dz_phys = f0_raw * (1.0 - u) * dt0_dz + f1_raw * u * dt1_dz
        
        acc_grad_z += grad_point * (dz_geom + dz_phys)

    tl.atomic_add(grad_z_ptr + pid_b, tl.sum(acc_grad_z))

class FusedPhysicsPhotometry(torch.autograd.Function):
    @staticmethod
    def forward(ctx, wave_rest, z, flux_rest, packed_filters):
        f_wave, f_weight, offsets, denoms = packed_filters
        wave_rest = wave_rest.double()
        z = z.double()
        flux_rest = flux_rest.double()
        output = torch.zeros((z.shape[0], len(offsets)-1), dtype=torch.float64, device=z.device)
        
        fused_physics_fwd_kernel[(z.shape[0], len(offsets)-1)](
            wave_rest, z, flux_rest,
            f_wave, f_weight, offsets,
            output,
            flux_rest.stride(0), flux_rest.stride(1),
            output.stride(0), output.stride(1),
            N_spec=wave_rest.shape[0]
        )
        ctx.save_for_backward(wave_rest, z, flux_rest, f_wave, f_weight, offsets, denoms)
        return output / denoms.unsqueeze(0)

    @staticmethod
    def backward(ctx, grad_output):
        wave_rest, z, flux_rest, f_wave, f_weight, offsets, denoms = ctx.saved_tensors
        grad_L = grad_output / denoms.unsqueeze(0)
        grad_z = torch.zeros_like(z)
        grad_flux = torch.zeros_like(flux_rest)
        
        fused_physics_bwd_kernel[(z.shape[0], len(offsets)-1)](
            grad_L, grad_z, grad_flux,
            wave_rest, z, flux_rest,
            f_wave, f_weight, offsets,
            grad_L.stride(0), grad_L.stride(1),
            flux_rest.stride(0), flux_rest.stride(1),
            N_spec=wave_rest.shape[0]
        )
        return None, grad_z, grad_flux, None

def pack_filters(filters, device):
    packed_waves = []
    packed_weights = []
    offsets = [0]
    denominators = []

    for (fw, ft) in filters:
        fw_t = torch.tensor(fw, dtype=torch.float64, device=device)
        ft_t = torch.tensor(ft, dtype=torch.float64, device=device)
        
        term_den = ft_t * fw_t
        denom = torch.trapezoid(term_den, fw_t)
        denominators.append(denom)

        d_lam = torch.zeros_like(fw_t)
        diffs = fw_t[1:] - fw_t[:-1]
        d_lam[:-1] += 0.5 * diffs
        d_lam[1:] += 0.5 * diffs
        
        w = ft_t * fw_t * d_lam
        packed_waves.append(fw_t)
        packed_weights.append(w)
        offsets.append(offsets[-1] + len(fw_t))

    return (
        torch.cat(packed_waves),
        torch.cat(packed_weights),
        torch.tensor(offsets, dtype=torch.int32, device=device),
        torch.tensor(denominators, dtype=torch.float64, device=device)
    )

def compute_physics_loss(
    z_pred, 
    target_mag, target_flux, flux_err, 
    soft_template_probs, 
    flux_rest_templates, 
    wave_rest_global, 
    packed_filters,
    device
):
    probs_d = soft_template_probs.double()
    zero_point = 31.4
    
    flux_rest = torch.matmul(probs_d, flux_rest_templates)
    
    f_model = FusedPhysicsPhotometry.apply(wave_rest_global, z_pred, flux_rest, packed_filters)
    
    weights = 1.0 / (flux_err**2)
    
    top = torch.sum(target_flux * f_model * weights, dim=1)
    bot = torch.sum(f_model**2 * weights, dim=1)
    
    a = top / (bot + 1e-32)
    a_safe = torch.clamp(a, min=0.0)
    
    f_final = f_model * a_safe.unsqueeze(1)
    f_final_safe = torch.clamp(f_final, min=1e-18)
    
    predicted_mag = -2.5 * torch.log10(f_final_safe) + zero_point
    
    import torch.nn.functional as F
    loss = F.mse_loss(predicted_mag, target_mag)
    
    return loss
