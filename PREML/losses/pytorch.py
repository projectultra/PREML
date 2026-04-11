import torch
import torch.nn as nn
import torch.nn.functional as F

def batch_torch_interp(x, xp, fp):
    """
    Interpolation function ensuring all ops are float64.
    x: Target wavelengths [B, N_filt] (double)
    xp: Source wavelengths [B, N_wave] (double)
    fp: Source fluxes [B, N_wave] (double)
    """
    B, M = xp.shape
    x = x.unsqueeze(0).expand(B, -1)
    
    # Sorting and gathering (Indices remain Long/Int64, Values are Float64)
    xp_sorted, sort_indices = torch.sort(xp, dim=1)
    fp_sorted = torch.gather(fp, 1, sort_indices)
    
    indices = torch.searchsorted(xp_sorted, x.contiguous(), right=True) - 1
    indices = torch.clamp(indices, 0, M - 2)
    
    x_left = torch.gather(xp_sorted, 1, indices)
    x_right = torch.gather(xp_sorted, 1, indices + 1)
    fp_left = torch.gather(fp_sorted, 1, indices)
    fp_right = torch.gather(fp_sorted, 1, indices + 1)
    
    # Precision critical calculation
    denominator = (x_right - x_left)
    
    slopes = (fp_right - fp_left) / denominator
    interpolated = fp_left + slopes * (x - x_left)
    
    # Boundary handling
    lower_mask = x < xp_sorted[:, 0].unsqueeze(1)
    upper_mask = x > xp_sorted[:, -1].unsqueeze(1)
    
    interpolated = torch.where(lower_mask, fp_sorted[:, 0].unsqueeze(1), interpolated)
    interpolated = torch.where(upper_mask, fp_sorted[:, -1].unsqueeze(1), interpolated)
    
    return interpolated

class MadauIGM(nn.Module):
    def __init__(self, device):
        super().__init__()
        # Define constants as doubles
        self.L_limit = torch.tensor(912.0, dtype=torch.float64, device=device)
        self.L_alpha = torch.tensor(1216.0, dtype=torch.float64, device=device)
        self.A = torch.tensor(0.0036, dtype=torch.float64, device=device)
        self.gamma = torch.tensor(3.46, dtype=torch.float64, device=device)

    def forward(self, wave_rest, z):
        # Ensure z is double
        z = z.double()
        if z.dim() == 1: z = z.unsqueeze(1)
        
        # wave_rest is already double from global definition
        wave = wave_rest.unsqueeze(0) 
        
        # Calculate Tau in double precision
        tau_eff = self.A * torch.pow(1.0 + z, self.gamma)
        
        forest_mask = (wave >= self.L_limit) & (wave <= self.L_alpha)
        limit_mask = (wave < self.L_limit)
        
        trans = torch.ones_like(wave.expand(z.shape[0], -1), dtype=torch.float64)
        
        # Apply extinction
        trans = torch.where(forest_mask, torch.exp(-tau_eff), trans)
        trans = torch.where(limit_mask, torch.zeros_like(trans), trans)
        
        return trans

def pack_filters(filters, device):
    """
    Packs original filters (wavelengths, transmittances) into GPU tensors
    """
    gpu_filters = []
    for (w, t) in filters:
        gpu_filters.append((
            torch.tensor(w, dtype=torch.float64, device=device), 
            torch.tensor(t, dtype=torch.float64, device=device)
        ))
    return gpu_filters

def compute_physics_loss(
    z_pred, 
    target_mag, 
    target_flux, 
    flux_err, 
    soft_template_probs, 
    flux_rest_templates, 
    wave_rest_global, 
    gpu_filters, 
    device
):
    """
    Computes reconstruction loss using strict Float64 precision in PyTorch.
    """
    z_pred_d = z_pred.double()
    target_mag_d = target_mag.double()
    target_flux_d = target_flux.double()
    flux_err_d = flux_err.double()
    probs_d = soft_template_probs.double()
    
    igm_module = MadauIGM(device=device)

    # SED Construction
    flux_rest = torch.matmul(probs_d, flux_rest_templates)
    
    if z_pred_d.dim() == 1:
        z_pred_d = z_pred_d.unsqueeze(1)

    # IGM Attenuation
    igm_trans = igm_module(wave_rest_global, z_pred_d)
    flux_attenuated = flux_rest * igm_trans
    
    # Redshift Dilution
    wave_obs = wave_rest_global.unsqueeze(0) * (1.0 + z_pred_d)
    
    # Filter Integration (Photometry)
    f_model_list = []
    for filt_wave_t, filt_trans_t in gpu_filters:
        flux_interp = batch_torch_interp(filt_wave_t, wave_obs, flux_attenuated)
        term_num = flux_interp * filt_trans_t * filt_wave_t
        term_den = filt_trans_t * filt_wave_t
        numerator = torch.trapezoid(term_num, filt_wave_t, dim=1)
        denominator = torch.trapezoid(term_den, filt_wave_t) 
        f_model_list.append(numerator / denominator)
        
    f_model = torch.stack(f_model_list, dim=1) 
    f_model = f_model / ((1.0 + z_pred_d) ** 2)

    # Scaling (Least Squares)
    weights = 1.0 / (flux_err_d**2)
    top = torch.sum(target_flux_d * f_model * weights, dim=1)
    bot = torch.sum(f_model**2 * weights, dim=1)
    a = top / (bot + 1e-32)
    f_model = f_model * a.unsqueeze(1)
    
    # Mag Conversion & Loss
    lambda_eff = torch.tensor([4770, 6230, 7630, 8700, 9900], dtype=torch.float64, device=device)  # Å for g,r,i,z,y
    c_angstrom = 2.99792458e18  # Speed of light in Å/s

    f_nu_eff = (lambda_eff / c_angstrom) * f_model  
    f_nu_eff_safe = torch.clamp(f_nu_eff, min=1e-18)
    predicted_mag = -2.5 * torch.log10(f_nu_eff_safe) - 48.60
    
    loss = F.mse_loss(predicted_mag, target_mag_d)
    return loss.float()
