import os
import yaml
import torch
import torch.optim as optim
import torch.nn.functional as F
import numpy as np
import wandb

from data.dataloaders import prepare_dataloaders
from models.pgnn import PGNN

# Triton Backend:
# from losses.triton import compute_physics_loss, pack_filters

# PyTorch Backend:
from losses.pytorch import compute_physics_loss, pack_filters

def load_filter(filename):
    with open(filename, 'r') as f:
        lines = f.readlines()
        wavelength = []
        transmittance = []
        for line in lines[1:]:
            w, t = map(float, line.split())
            wavelength.append(w)
            transmittance.append(t)
        return np.array(wavelength), np.array(transmittance)

def train():
    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    print(f"Running on: {device}")

    # Load Config
    with open('configs/train_config.yaml', 'r') as f:
        config = yaml.safe_load(f)

    # 1. Load Filters and SED
    FILTER_PATH_PREFIX = 'data/wHSC-' 
    filters = []
    try:
        for band in ['g', 'r2', 'i2', 'z', 'Y']:
            filters.append(load_filter(f"{FILTER_PATH_PREFIX}{band}.txt"))
        packed_filters = pack_filters(filters, device)
    except FileNotFoundError:
        print("Filters not found, please update paths.")
        packed_filters = None

    try:
        SED_FILE_PATH = "data/COSMOS_SED.npy"
        sed_dict = np.load(SED_FILE_PATH, allow_pickle=True).item()
        wavelengths = np.linspace(500.0, 20000.0, 5000)
        fluxes_list = []
        for key in sorted(sed_dict.keys()):
            data = sed_dict[key]
            w = np.asarray(data['wavelengths']).flatten()
            f = np.asarray(data['fluxes']).flatten()
            f_interp = np.interp(wavelengths, w, f)
            fluxes_list.append(f_interp)
        flux_rest_templates = torch.tensor(np.array(fluxes_list), dtype=torch.float64).to(device)
        wave_rest_global = torch.tensor(wavelengths, dtype=torch.float64).to(device)
        n_templates = flux_rest_templates.shape[0]
    except FileNotFoundError:
        print("SED templates not found, please update paths.")
        n_templates = 10
        flux_rest_templates, wave_rest_global = None, None

    # 2. Model & Optimizer Setup
    model = PGNN(
        image_shape=(5, 64, 64),
        n_templates=n_templates
    ).to(device)
    
    optimizer = optim.NAdam(model.parameters(), lr=config['learning_rate'])
    scheduler = optim.lr_scheduler.ReduceLROnPlateau(optimizer, mode='min', factor=0.5, patience=2, min_lr=1e-6)

    epochs = config['epochs']
    lambda_phy = config['lambda_phy']
    lambda_kl = config['lambda_kl']
    temp_start = config['temp_start']
    temp_end = config['temp_end']

    os.makedirs(config['output_dir'], exist_ok=True)

    # 3. Data Loading
    train_loader, val_loader, test_loader = prepare_dataloaders(config)

    # 4. Initialize WandB
    # wandb.init(project="", config=config)
    # wandb.watch(model, log="all", log_freq=128)

    print("Starting Training...")
    for epoch in range(epochs):
        current_temp = temp_start - (temp_start - temp_end) * (epoch / epochs)
        model.train()
        
        train_loss, train_nll, train_phy = 0.0, 0.0, 0.0
        
        for phot, img, fluxes, flux_errs, target in train_loader:
            phot, img, fluxes, flux_errs, target = (x.to(device) for x in (phot, img, fluxes, flux_errs, target))
            # Shape corrections for BNN models
            target = target.view(-1, 1)
            
            optimizer.zero_grad()
            mu, var, template_logits, _ = model(img, phot)
            
            loss_nll = F.gaussian_nll_loss(input=mu, target=target, var=var, eps=1e-6, full=True)
            
            soft_probs = F.gumbel_softmax(template_logits, tau=current_temp, hard=False, dim=-1)
            
            if packed_filters is not None and flux_rest_templates is not None:
                loss_phy = compute_physics_loss(
                    mu, phot, fluxes, flux_errs, soft_probs, 
                    flux_rest_templates, wave_rest_global, packed_filters, device
                )
            else:
                loss_phy = torch.tensor(0.0).to(device)

            loss = loss_nll + lambda_phy * loss_phy
            loss.backward()
            
            torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=4.0)
            optimizer.step()
            
            train_loss += loss.item()
            train_nll += loss_nll.item()
            train_phy += loss_phy.item()
            
        avg_train_loss = train_loss / len(train_loader) if len(train_loader) > 0 else 0
        avg_train_nll = train_nll / len(train_loader) if len(train_loader) > 0 else 0
        avg_train_phy = train_phy / len(train_loader) if len(train_loader) > 0 else 0
        
        # wandb.log({
        #     "epoch": epoch + 1,
        #     "train/loss": avg_train_loss,
        #     "train/nll_loss": avg_train_nll,
        #     "train/phy_loss": avg_train_phy,
        #     "train/learning_rate": optimizer.param_groups[0]['lr'],
        #     "train/temperature": current_temp
        # })
        
        # Validation
        model.eval()
        val_loss, val_nll, val_phy = 0.0, 0.0, 0.0
        with torch.no_grad():
            for phot, img, fluxes, flux_errs, target in val_loader:
                phot, img, fluxes, flux_errs, target = (x.to(device) for x in (phot, img, fluxes, flux_errs, target))
                target = target.view(-1, 1)
                
                mu, var, template_logits, _ = model(img, phot)
                loss_nll = F.gaussian_nll_loss(input=mu, target=target, var=var, eps=1e-6, full=True)
                
                soft_probs = F.gumbel_softmax(template_logits, tau=current_temp, hard=False, dim=-1)
                if packed_filters is not None and flux_rest_templates is not None:
                    loss_phy = compute_physics_loss(
                        mu, phot, fluxes, flux_errs, soft_probs, 
                        flux_rest_templates, wave_rest_global, packed_filters, device
                    )
                else:
                    loss_phy = torch.tensor(0.0).to(device)
                
                loss = loss_nll + lambda_phy * loss_phy
                
                val_loss += loss.item()
                val_nll += loss_nll.item()
                val_phy += loss_phy.item()
                
        avg_val_loss = val_loss / len(val_loader) if len(val_loader) > 0 else 0
        avg_val_nll = val_nll / len(val_loader) if len(val_loader) > 0 else 0
        avg_val_phy = val_phy / len(val_loader) if len(val_loader) > 0 else 0
        
        # wandb.log({
        #     "val/loss": avg_val_loss,
        #     "val/nll_loss": avg_val_nll,
        #     "val/phy_loss": avg_val_phy
        # })
        
        scheduler.step(avg_val_loss)

        if len(train_loader) > 0:
            print(f"Epoch {epoch+1}/{epochs} | Train Loss: {avg_train_loss:.4f} (NLL: {avg_train_nll:.4f}) | Val Loss: {avg_val_loss:.4f} (NLL: {avg_val_nll:.4f})")
            model_path = os.path.join(config['output_dir'], f"model_{epoch}.pth")
            torch.save(model.state_dict(), model_path)
            # Log model artifact to wandb
            # wandb.save(model_path)
            
    # wandb.finish()

if __name__ == "__main__":
    train()
