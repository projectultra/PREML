import os
import sys
import yaml
import torch
import numpy as np
import pandas as pd
import tqdm

# Add project root to sys.path
sys.path.append(os.getcwd())

from data.dataloaders import prepare_test_dataloader
from models.pgnn import PGNN

def evaluate():
    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    print(f"Evaluating on: {device}")

    # Load Config
    try:
        with open('configs/train_config.yaml', 'r') as f:
            config = yaml.safe_load(f)
    except FileNotFoundError:
        print("Config file not found. Using defaults.")
        config = {'batch_size': 128}

    # 1. Model Setup
    model = PGNN(
        image_shape=(5, 64, 64),
        n_templates=0
    ).to(device)
    
    # Load best model from results directory
    model_path = os.path.join('results', 'best_model.pth')
    if os.path.exists(model_path):
        try:
            model.load_state_dict(torch.load(model_path, map_location=device))
            print(f"Loaded model from {model_path}")
        except Exception as e:
            print(f"Error loading model: {e}")
            return
    else:
        print(f"Model not found at {model_path}. Please ensure it exists.")
        return

    model.eval()

    # 2. Data Loading
    print("Loading test data...")
    test_loader = prepare_test_dataloader(config)

    # 3. Inference
    all_preds = []
    all_targets = []
    
    print("Running Inference...")
    with torch.no_grad():
        for phot, img, fluxes, flux_errs, target in tqdm.tqdm(test_loader):
            phot, img, target = (x.to(device) for x in (phot, img, target))
            
            mu, var, _, _ = model(img, phot)
            
            all_preds.append(mu.cpu().numpy())
            all_targets.append(target.cpu().numpy())

    all_preds = np.concatenate(all_preds).flatten()
    all_targets = np.concatenate(all_targets).flatten()

    # 4. Save results to CSV
    results_df = pd.DataFrame({
        'predictions': all_preds,
        'actuals': all_targets
    })
    output_path = os.path.join('results', 'predictions.csv')
    os.makedirs('results', exist_ok=True)
    results_df.to_csv(output_path, index=False)
    print(f"Results saved to {output_path}")

if __name__ == "__main__":
    evaluate()

