import { useEffect, useState } from 'react';
import {
  Box, Grid, Card, CardContent, Typography, Button, Chip,
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, IconButton, Stack, LinearProgress, Tooltip
} from '@mui/material';
import { Add, Delete, Edit, Cloud } from '@mui/icons-material';
import { environmentsApi } from '../services/api';
import { Environment } from '../types';

const COLORS = ['#22c55e', '#6366f1', '#f59e0b', '#ef4444', '#22d3ee', '#a855f7', '#ec4899'];

export default function EnvironmentsPage() {
  const [envs, setEnvs] = useState<Environment[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ name: '', slug: '', description: '', color: '#6366f1' });
  const [error, setError] = useState('');

  const fetch = () => environmentsApi.list().then(res => setEnvs(res.data)).finally(() => setLoading(false));

  useEffect(() => { fetch(); }, []);

  const handleCreate = async () => {
    if (!form.name || !form.slug) { setError('Name and slug are required'); return; }
    try {
      await environmentsApi.create(form);
      setCreateOpen(false);
      setForm({ name: '', slug: '', description: '', color: '#6366f1' });
      fetch();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { detail?: string } } };
      setError(e.response?.data?.detail || 'Failed to create');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this environment?')) return;
    try {
      await environmentsApi.delete(id);
      fetch();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { detail?: string } } };
      alert(e.response?.data?.detail || 'Cannot delete');
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h5" fontWeight={700}>Environments</Typography>
          <Typography variant="body2" color="text.secondary">Manage deployment environments</Typography>
        </Box>
        <Button variant="contained" startIcon={<Add />} onClick={() => setCreateOpen(true)}
          sx={{ background: 'linear-gradient(135deg, #6366f1, #4f46e5)' }}>
          New Environment
        </Button>
      </Box>

      {loading ? (
        <LinearProgress />
      ) : (
        <Grid container spacing={2}>
          {envs.map(env => (
            <Grid item xs={12} sm={6} md={4} key={env.id}>
              <Card sx={{ height: '100%', borderTop: `3px solid ${env.color}` }}>
                <CardContent sx={{ p: 3 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Box sx={{ width: 36, height: 36, borderRadius: 1.5, bgcolor: `${env.color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Cloud sx={{ color: env.color, fontSize: 20 }} />
                      </Box>
                      <Box>
                        <Typography variant="subtitle1" fontWeight={600}>{env.name}</Typography>
                        <Typography variant="caption" sx={{ fontFamily: 'JetBrains Mono', color: 'text.secondary' }}>{env.slug}</Typography>
                      </Box>
                    </Box>
                    <Tooltip title="Delete">
                      <IconButton size="small" color="error" onClick={() => handleDelete(env.id)}>
                        <Delete fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>

                  {env.description && (
                    <Typography variant="body2" color="text.secondary" mb={2}>{env.description}</Typography>
                  )}

                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Chip
                      label={env.is_active ? 'Active' : 'Inactive'}
                      size="small"
                      color={env.is_active ? 'success' : 'default'}
                    />
                    <Typography variant="caption" color="text.secondary">
                      {env.flag_count ?? 0} flags
                    </Typography>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}

          {envs.length === 0 && (
            <Grid item xs={12}>
              <Card sx={{ p: 6, textAlign: 'center' }}>
                <Cloud sx={{ fontSize: 48, color: 'text.secondary', mb: 1 }} />
                <Typography color="text.secondary">No environments yet</Typography>
              </Card>
            </Grid>
          )}
        </Grid>
      )}

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>New Environment</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Stack spacing={2}>
            <TextField label="Name" fullWidth value={form.name}
              onChange={e => setForm(p => ({ ...p, name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '-') }))} />
            <TextField label="Slug" fullWidth value={form.slug}
              onChange={e => setForm(p => ({ ...p, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') }))}
              InputProps={{ sx: { fontFamily: 'JetBrains Mono' } }} />
            <TextField label="Description" fullWidth multiline rows={2} value={form.description}
              onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
            <Box>
              <Typography variant="caption" color="text.secondary" mb={1} display="block">Color</Typography>
              <Stack direction="row" spacing={1}>
                {COLORS.map(c => (
                  <Box key={c} onClick={() => setForm(p => ({ ...p, color: c }))}
                    sx={{ width: 28, height: 28, borderRadius: '50%', bgcolor: c, cursor: 'pointer', border: form.color === c ? '3px solid white' : '3px solid transparent', transition: '0.15s' }} />
                ))}
              </Stack>
            </Box>
            {error && <Typography color="error" variant="caption">{error}</Typography>}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCreate}>Create</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
