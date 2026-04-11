import torch
import torch.nn as nn

class CNNBackbone(nn.Module):
    def __init__(self, in_channels, embed_dim):
        super(CNNBackbone, self).__init__()
        self.net = nn.Sequential(
            nn.Conv2d(in_channels, 128, 3, padding=1),
            nn.MaxPool2d(2, 2),
            nn.Tanh(),
            nn.Conv2d(128, 128, 3, padding=1),
            nn.MaxPool2d(2, 2),
            nn.Tanh(),
            nn.Conv2d(128, 128, 3, padding=1),
            nn.MaxPool2d(2, 2),
            nn.Tanh(),
            nn.Conv2d(128, 128, 3, padding=1),
            nn.MaxPool2d(2, 2),
            nn.Tanh(),
            nn.Conv2d(128, 128, 3, padding=1),
            nn.MaxPool2d(2, 2),
            nn.Tanh(),
            nn.Conv2d(128, embed_dim, 3, padding=1),
            nn.Tanh()
        )
        
    def forward(self, x):
        return self.net(x)

class PhotometricLSTM(nn.Module):
    def __init__(self, num_bands, embed_dim, hidden_size, num_layers, dropout):
        super(PhotometricLSTM, self).__init__()
        self.input_dense = nn.Linear(1, embed_dim)
        self.lstm = nn.LSTM(
            input_size=embed_dim,
            hidden_size=hidden_size,
            num_layers=num_layers,
            dropout=dropout if num_layers > 1 else 0.0,
            batch_first=True,
            bidirectional=True
        )
        self.lstm_proj = nn.Linear(2 * hidden_size, embed_dim)
        self.lstm_dropout = nn.Dropout(dropout)
        
    def forward(self, x):
        y = x.unsqueeze(-1)
        y = self.input_dense(y)
        lstm_out, _ = self.lstm(y)
        query = self.lstm_proj(lstm_out)
        query = self.lstm_dropout(query)
        return query

class CrossAttentionBlock(nn.Module):
    def __init__(self, embed_dim, num_layers, dropout):
        super(CrossAttentionBlock, self).__init__()
        self.layers = nn.ModuleList([
            nn.MultiheadAttention(embed_dim=embed_dim, num_heads=8, batch_first=True, dropout=dropout)
            for _ in range(num_layers)
        ])
        
    def forward(self, query, key, value):
        for layer in self.layers:
            query, attn = layer(query=query, key=key, value=value)
        return query, attn
