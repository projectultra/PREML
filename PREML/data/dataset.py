import torch
from torch.utils.data import Dataset
import h5py
import numpy as np
import pandas as pd
from sklearn.preprocessing import MinMaxScaler

class GalaxiesDataset(Dataset):
    def __init__(self, photometry, images, labels, fluxes=None, flux_errs=None):
        self.photometry = torch.FloatTensor(photometry)
        if images is not None:
            self.images = torch.FloatTensor(images)
        else:
            self.images = None
        self.labels = torch.FloatTensor(labels)
        
        self.fluxes = torch.tensor(fluxes, dtype=torch.float64) if fluxes is not None else None
        self.flux_errs = torch.tensor(flux_errs, dtype=torch.float64) if flux_errs is not None else None

    def __len__(self):
        return len(self.labels)

    def __getitem__(self, idx):
        out = (self.photometry[idx],)
        if self.images is not None:
            out += (self.images[idx],)
        if self.fluxes is not None:
            out += (self.fluxes[idx], self.flux_errs[idx])
        out += (self.labels[idx],)
        return out
