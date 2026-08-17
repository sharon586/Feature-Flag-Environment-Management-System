import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Card, CardContent, Typography, Button, TextField, InputAdornment,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Switch, Chip, IconButton, MenuItem, Select, FormControl, InputLabel,
  LinearProgress, Tooltip, Dialog, DialogTitle, DialogContent, DialogActions,
  Skeleton, Stack, SelectChangeEvent
} from '@mui/material';
import { Search, Add, Edit, Delete, Visibility, FilterList } from '@mui/icons-material';
import { flagsApi, environmentsApi } from '../services/api';
import { FeatureFlag, Environment } from '../types';
import CreateFlagDialog from '../components/flags/CreateFlagDialog';

export default function FlagsPage() {
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [envFilter, setEnvFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteFlag, setDeleteFlag] = useState<FeatureFlag | null>(null);
  const navigate = useNavigate();

  const fetchFlags = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = {};
      if (search) params.search = search;
      if (envFilter) params.environment_id = envFilter;
      if (statusFilter !== '') params.is_enabled = statusFilter === 'enabled';
      const res = await flagsApi.list(params);
      setFlags(res.data);
    } finally {
      setLoading(false);
    }
  }, [search, envFilter, statusFilter]);

  useEffect(() => {
    environmentsApi.list().then(res => setEnvironments(res.data));
  }, []);

  useEffect(() => {
    const t = setTimeout(fetchFlags, 300);
    return () => clearTimeout(t);
  }, [fetchFlags]);

  const handleToggle = async (flag: FeatureFlag) => {
    await flagsApi.toggle(flag.id);
    fetchFlags();
  };

  const handleDelete = async () => {
    if (!deleteFlag) return;
    await flagsApi.delete(deleteFlag.id);
    setDeleteFlag(null);
    fetchFlags();
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h5" fontWeight={700}>Feature Flags</Typography>
          <Typography variant="body2" color="text.secondary">Manage feature toggles across environments</Typography>
        </Box>
        <Button variant="contained" startIcon={<Add />} onClick={() => setCreateOpen(true)}
          sx={{ background: 'linear-gradient(135deg, #6366f1, #4f46e5)' }}>
          New Flag
        </Button>
      </Box>

      {/* Filters */}
      <Card sx={{ mb: 2 }}>
        <CardContent sx={{ p: 2 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <TextField
              placeholder="Search flags..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              size="small"
              sx={{ flex: 1 }}
              InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }}
            />
            <FormControl size="small" sx={{ minWidth: 150 }}>
              <InputLabel>Environment</InputLabel>
              <Select value={envFilter} label="Environment" onChange={(e: SelectChangeEvent) => setEnvFilter(e.target.value)}>
                <MenuItem value="">All</MenuItem>
                {environments.map(env => <MenuItem key={env.id} value={env.id}>{env.name}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 130 }}>
              <InputLabel>Status</InputLabel>
              <Select value={statusFilter} label="Status" onChange={(e: SelectChangeEvent) => setStatusFilter(e.target.value)}>
                <MenuItem value="">All</MenuItem>
                <MenuItem value="enabled">Enabled</MenuItem>
                <MenuItem value="disabled">Disabled</MenuItem>
              </Select>
            </FormControl>
          </Stack>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Flag</TableCell>
                <TableCell>Key</TableCell>
                <TableCell>Environment</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Rollout</TableCell>
                <TableCell>Updated</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <TableRow key={i}>
                    {[...Array(7)].map((_, j) => <TableCell key={j}><Skeleton /></TableCell>)}
                  </TableRow>
                ))
              ) : flags.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <Typography color="text.secondary">No flags found</Typography>
                    <Button size="small" startIcon={<Add />} sx={{ mt: 1 }} onClick={() => setCreateOpen(true)}>Create your first flag</Button>
                  </TableCell>
                </TableRow>
              ) : flags.map(flag => (
                <TableRow key={flag.id} hover sx={{ cursor: 'pointer' }}>
                  <TableCell onClick={() => navigate(`/flags/${flag.id}`)}>
                    <Typography variant="body2" fontWeight={500}>{flag.name}</Typography>
                    {flag.tags && flag.tags.length > 0 && (
                      <Stack direction="row" spacing={0.5} mt={0.5} flexWrap="wrap">
                        {flag.tags.slice(0, 3).map(tag => (
                          <Chip key={tag} label={tag} size="small" sx={{ height: 16, fontSize: '0.6rem' }} />
                        ))}
                      </Stack>
                    )}
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" sx={{ fontFamily: 'JetBrains Mono', color: 'primary.light', bgcolor: 'rgba(99,102,241,0.1)', px: 1, py: 0.25, borderRadius: 1 }}>
                      {flag.key}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    {flag.environment && (
                      <Chip
                        label={flag.environment.name}
                        size="small"
                        sx={{ bgcolor: `${flag.environment.color}22`, color: flag.environment.color, fontWeight: 500 }}
                      />
                    )}
                  </TableCell>
                  <TableCell>
                    <Switch
                      size="small"
                      checked={flag.is_enabled}
                      onChange={() => handleToggle(flag)}
                      color="success"
                      onClick={(e) => e.stopPropagation()}
                    />
                  </TableCell>
                  <TableCell sx={{ minWidth: 120 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <LinearProgress variant="determinate" value={flag.rollout_percentage} sx={{ flex: 1, height: 6 }} />
                      <Typography variant="caption" color="text.secondary">{flag.rollout_percentage}%</Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" color="text.secondary">
                      {new Date(flag.updated_at).toLocaleDateString()}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                      <Tooltip title="View"><IconButton size="small" onClick={() => navigate(`/flags/${flag.id}`)}><Visibility fontSize="small" /></IconButton></Tooltip>
                      <Tooltip title="Delete"><IconButton size="small" color="error" onClick={(e) => { e.stopPropagation(); setDeleteFlag(flag); }}><Delete fontSize="small" /></IconButton></Tooltip>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* Create Dialog */}
      <CreateFlagDialog open={createOpen} onClose={() => setCreateOpen(false)} onCreated={fetchFlags} environments={environments} />

      {/* Delete Dialog */}
      <Dialog open={Boolean(deleteFlag)} onClose={() => setDeleteFlag(null)}>
        <DialogTitle>Delete Flag</DialogTitle>
        <DialogContent>
          <Typography>Are you sure you want to delete <strong>{deleteFlag?.name}</strong>? This cannot be undone.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteFlag(null)}>Cancel</Button>
          <Button variant="contained" color="error" onClick={handleDelete}>Delete</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
