import torch
import torch.nn as nn

class PGNN(nn.Module):
    def __init__(
        self,
        image_shape=(5, 64, 64),
        num_bands=5,
        lstm_hidden=64,
        lstm_layers=2,
        embed_dim=128,
        num_attention_layers=4,
        dropout=0.1,
        n_templates=0
    ):
        super(PGNN, self).__init__()
        
        # --- CNN Backbone with named attributes for state_dict compatibility ---
        self.conv1 = nn.Conv2d(in_channels=image_shape[0], out_channels=128, kernel_size=3, padding=1)
        self.pool1 = nn.MaxPool2d(2, 2)
        self.convact1 = nn.Tanh()

        self.conv2 = nn.Conv2d(128, 128, 3, padding=1)
        self.pool2 = nn.MaxPool2d(2, 2)
        self.convact2 = nn.Tanh()

        self.conv3 = nn.Conv2d(128, 128, 3, padding=1)
        self.pool3 = nn.MaxPool2d(2, 2)
        self.convact3 = nn.Tanh()

        self.conv4 = nn.Conv2d(128, 128, 3, padding=1)
        self.pool4 = nn.MaxPool2d(2, 2)
        self.convact4 = nn.Tanh()

        self.conv5 = nn.Conv2d(128, 128, 3, padding=1)
        self.pool5 = nn.MaxPool2d(2, 2)
        self.convact5 = nn.Tanh()

        self.conv6 = nn.Conv2d(128, embed_dim, 3, padding=1)
        self.convact6 = nn.Tanh()

        self.flatten = nn.Flatten()
        
        # --- Photometric LSTM path ---
        self.num_bands = num_bands
        self.embed_dim = embed_dim
        self.input_dense = nn.Linear(1, embed_dim)
        self.lstm = nn.LSTM(
            input_size=embed_dim,
            hidden_size=lstm_hidden,
            num_layers=lstm_layers,
            dropout=dropout if lstm_layers > 1 else 0.0,
            batch_first=True,
            bidirectional=True
        )
        self.lstm_proj = nn.Linear(2 * lstm_hidden, embed_dim)
        self.lstm_dropout = nn.Dropout(dropout)

        # --- Stacked Cross-Attention Blocks ---
        self.num_attention_layers = num_attention_layers
        self.cross_attention_layers = nn.ModuleList([
            nn.MultiheadAttention(embed_dim=embed_dim, num_heads=8, batch_first=True, dropout=dropout)
            for _ in range(num_attention_layers)
        ])

        # --- Output heads ---
        self.mu_head = nn.Sequential(
            nn.Linear(embed_dim * num_bands, 256),
            nn.ReLU(),
            nn.Dropout(dropout),
            nn.Linear(256, 1),
            nn.Softplus()
        )
        self.logvar_head = nn.Sequential(
            nn.Linear(embed_dim * num_bands, 256),
            nn.ReLU(),
            nn.Dropout(dropout),
            nn.Linear(256, 1),
        )
        
        self.n_templates = n_templates
        if n_templates > 0:
            self.template_head = nn.Sequential(
                nn.Linear(embed_dim * num_bands, 32),
                nn.ReLU(),
                nn.Linear(32, n_templates)
            )

    def forward(self, image_input, num_input):
        x = self.conv1(image_input)
        x = self.pool1(x); x = self.convact1(x)
        x = self.conv2(x)
        x = self.pool2(x); x = self.convact2(x)
        x = self.conv3(x)
        x = self.pool3(x); x = self.convact3(x)
        x = self.conv4(x)
        x = self.pool4(x); x = self.convact4(x)
        x = self.conv5(x)
        x = self.pool5(x); x = self.convact5(x)
        x = self.conv6(x); x = self.convact6(x)

        x = x.flatten(2)              # (B, embed_dim, 4)
        x = x.permute(0, 2, 1)        # (B, 4, embed_dim)

        y = num_input.unsqueeze(-1)   # (B, num_bands, 1)
        y = self.input_dense(y)       # (B, num_bands, embed_dim)
        lstm_out, _ = self.lstm(y)    # (B, num_bands, 2*lstm_hidden)
        query = self.lstm_proj(lstm_out)
        query = self.lstm_dropout(query)

        attn_weights = None
        for attn_layer in self.cross_attention_layers:
            query, attn_weights = attn_layer(query=query, key=x, value=x)

        combined = self.flatten(query)  # (B, embed_dim * num_bands)
        mu = self.mu_head(combined)     # (B, 1)
        log_var = self.logvar_head(combined) # (B, 1)
        var = torch.exp(log_var)
        
        template_logits = None
        if self.n_templates > 0:
            template_logits = self.template_head(combined)
            
        return mu, var, template_logits, attn_weights
