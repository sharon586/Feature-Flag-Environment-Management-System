import { useState } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, TextField, Grid, MenuItem, FormControl,
  InputLabel, Select, Slider, Typography, Box, Chip, Stack
} from '@mui/material';
import { flagsApi } from '../../services/api';
import { Environment } from '../../types';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
  environments: Environment[];
}

export default function CreateFlagDialog({ open, onClose, onCreated, environments }: Props) {
  const [form, setForm] = useState({
    name: '', key: '', description: '',
    environment_id: '', rollout_percentage: 0, tags: [] as string[],
  });
  const [tagInput, setTagInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (field: string, value: unknown) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (field === 'name' && typeof value === 'string') {
      setForm(prev => ({ ...prev, name: value, key: value.toLowerCase().replace(/[^a-z0-9]/g, '_') }));
    }
  };

  const addTag = () => {
    const t = tagInput.trim();
    if (t && !form.tags.includes(t)) {
      setForm(prev => ({ ...prev, tags: [...prev.tags, t] }));
    }
    setTagInput('');
  };

  const handleSubmit = async () => {
    if (!form.name || !form.key || !form.environment_id) {
      setError('Name, key and environment are required');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await flagsApi.create({
        name: form.name,
        key: form.key,
        description: form.description,
        environment_id: Number(form.environment_id),
        rollout_percentage: form.rollout_percentage,
        tags: form.tags,
      });
      onCreated();
      onClose();
      setForm({ name: '', key: '', description: '', environment_id: '', rollout_percentage: 0, tags: [] });
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { detail?: string } } };
      setError(axiosErr.response?.data?.detail || 'Failed to create flag');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Create Feature Flag</DialogTitle>
      <DialogContent sx={{ pt: 2 }}>
        <Grid container spacing={2}>
          <Grid item xs={12}>
            <TextField label="Flag Name" fullWidth value={form.name} onChange={e => handleChange('name', e.target.value)} required />
          </Grid>
          <Grid item xs={12}>
            <TextField label="Flag Key" fullWidth value={form.key}
              onChange={e => handleChange('key', e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'))}
              required helperText="Unique identifier used in code"
              InputProps={{ sx: { fontFamily: 'JetBrains Mono', fontSize: '0.875rem' } }}
            />
          </Grid>
          <Grid item xs={12}>
            <FormControl fullWidth size="small" required>
              <InputLabel>Environment</InputLabel>
              <Select value={form.environment_id} label="Environment" onChange={e => handleChange('environment_id', e.target.value)}>
                {environments.map(env => (
                  <MenuItem key={env.id} value={env.id}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: env.color }} />
                      {env.name}
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12}>
            <TextField label="Description" fullWidth multiline rows={2} value={form.description} onChange={e => handleChange('description', e.target.value)} />
          </Grid>
          <Grid item xs={12}>
            <Typography variant="body2" gutterBottom>Rollout Percentage: <strong>{form.rollout_percentage}%</strong></Typography>
            <Slider
              value={form.rollout_percentage}
              onChange={(_, v) => handleChange('rollout_percentage', v)}
              min={0} max={100} step={5}
              marks={[{ value: 0, label: '0%' }, { value: 50, label: '50%' }, { value: 100, label: '100%' }]}
            />
          </Grid>
          <Grid item xs={12}>
            <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
              <TextField
                label="Add Tag" size="small" value={tagInput}
                onChange={e => setTagInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addTag())}
                sx={{ flex: 1 }}
              />
              <Button variant="outlined" onClick={addTag} size="small">Add</Button>
            </Box>
            <Stack direction="row" spacing={0.5} flexWrap="wrap" gap={0.5}>
              {form.tags.map(tag => (
                <Chip key={tag} label={tag} size="small" onDelete={() => setForm(p => ({ ...p, tags: p.tags.filter(t => t !== tag) }))} />
              ))}
            </Stack>
          </Grid>
          {error && <Grid item xs={12}><Typography color="error" variant="caption">{error}</Typography></Grid>}
        </Grid>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={handleSubmit} disabled={loading}>
          {loading ? 'Creating...' : 'Create Flag'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
