import { useEffect, useState } from 'react';
import {
  Box, Card, Typography, Button, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Avatar, Chip, Switch,
  IconButton, Tooltip, Skeleton, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, MenuItem, Select, FormControl, InputLabel, Stack
} from '@mui/material';
import { Add, Delete } from '@mui/icons-material';
import { usersApi } from '../services/api';
import api from '../services/api';
import { User, Role } from '../types';

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ email: '', username: '', full_name: '', password: '', role_id: 4 });
  const [error, setError] = useState('');

  const loadData = () => {
    Promise.all([usersApi.list(), usersApi.roles()])
      .then(([u, r]) => { setUsers(u.data); setRoles(r.data); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadData(); }, []);

  const handleToggleActive = async (user: User) => {
    await usersApi.update(user.id, { is_active: !user.is_active });
    loadData();
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this user?')) return;
    await usersApi.delete(id);
    loadData();
  };

  const handleCreate = async () => {
    if (!form.email || !form.username || !form.password) { setError('Email, username and password are required'); return; }
    try {
      await api.post('/auth/register', form);
      setCreateOpen(false);
      setForm({ email: '', username: '', full_name: '', password: '', role_id: 4 });
      setError('');
      loadData();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { detail?: string } } };
      setError(e.response?.data?.detail || 'Failed to create user');
    }
  };

  const roleColor: Record<string, 'error' | 'warning' | 'info' | 'default'> = {
    super_admin: 'error', admin: 'warning', developer: 'info', viewer: 'default',
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h5" fontWeight={700}>Users</Typography>
          <Typography variant="body2" color="text.secondary">Manage user accounts and roles</Typography>
        </Box>
        <Button variant="contained" startIcon={<Add />} onClick={() => setCreateOpen(true)}
          sx={{ background: 'linear-gradient(135deg, #6366f1, #4f46e5)' }}>
          New User
        </Button>
      </Box>

      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>User</TableCell>
                <TableCell>Username</TableCell>
                <TableCell>Role</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Last Login</TableCell>
                <TableCell>Joined</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                [...Array(4)].map((_, i) => (
                  <TableRow key={i}>
                    {[...Array(7)].map((_, j) => <TableCell key={j}><Skeleton /></TableCell>)}
                  </TableRow>
                ))
              ) : users.map(user => (
                <TableRow key={user.id} hover>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.dark', fontSize: '0.8rem' }}>
                        {user.username[0].toUpperCase()}
                      </Avatar>
                      <Box>
                        <Typography variant="body2" fontWeight={500}>{user.full_name || user.username}</Typography>
                        <Typography variant="caption" color="text.secondary">{user.email}</Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" sx={{ fontFamily: 'JetBrains Mono' }}>{user.username}</Typography>
                  </TableCell>
                  <TableCell>
                    <Chip label={user.role?.name || 'unknown'} size="small" color={roleColor[user.role?.name || ''] || 'default'} />
                  </TableCell>
                  <TableCell>
                    <Switch size="small" checked={user.is_active} onChange={() => handleToggleActive(user)} color="success" />
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" color="text.secondary">
                      {user.last_login ? new Date(user.last_login).toLocaleDateString() : 'Never'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" color="text.secondary">{new Date(user.created_at).toLocaleDateString()}</Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="Delete">
                      <IconButton size="small" color="error" onClick={() => handleDelete(user.id)}>
                        <Delete fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>New User</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Stack spacing={2}>
            <TextField label="Full Name" fullWidth value={form.full_name} onChange={e => setForm(p => ({ ...p, full_name: e.target.value }))} />
            <TextField label="Username" fullWidth value={form.username} onChange={e => setForm(p => ({ ...p, username: e.target.value }))} required />
            <TextField label="Email" fullWidth type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required />
            <TextField label="Password" fullWidth type="password" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} required />
            <FormControl fullWidth size="small">
              <InputLabel>Role</InputLabel>
              <Select value={form.role_id} label="Role" onChange={e => setForm(p => ({ ...p, role_id: Number(e.target.value) }))}>
                {roles.map(r => <MenuItem key={r.id} value={r.id}>{r.name}</MenuItem>)}
              </Select>
            </FormControl>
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
