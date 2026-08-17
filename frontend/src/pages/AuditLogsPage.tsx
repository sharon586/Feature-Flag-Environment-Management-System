import { useEffect, useState, useCallback } from 'react';
import {
  Box, Card, Typography, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Chip, Skeleton,
  TextField, InputAdornment, MenuItem, Select, FormControl,
  InputLabel, Stack, Avatar, Tooltip, SelectChangeEvent
} from '@mui/material';
import { History, Search } from '@mui/icons-material';
import { analyticsApi } from '../services/api';
import { AuditLog } from '../types';

const ACTION_COLORS: Record<string, 'success' | 'error' | 'warning' | 'info' | 'default'> = {
  CREATE: 'success',
  DELETE: 'error',
  ENABLE: 'success',
  DISABLE: 'warning',
  UPDATE: 'info',
};

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState('');
  const [search, setSearch] = useState('');

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { limit: 100 };
      if (actionFilter) params.action = actionFilter;
      const res = await analyticsApi.auditLogs(params);
      setLogs(res.data);
    } finally {
      setLoading(false);
    }
  }, [actionFilter]);

  useEffect(() => { fetch(); }, [fetch]);

  const filtered = search
    ? logs.filter(l =>
        l.feature_flag?.name?.toLowerCase().includes(search.toLowerCase()) ||
        l.user?.username?.toLowerCase().includes(search.toLowerCase()) ||
        l.action.toLowerCase().includes(search.toLowerCase())
      )
    : logs;

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" fontWeight={700}>Audit Logs</Typography>
        <Typography variant="body2" color="text.secondary">Complete change history across all feature flags</Typography>
      </Box>

      <Card sx={{ mb: 2 }}>
        <Box sx={{ p: 2 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <TextField
              placeholder="Search logs..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              size="small"
              sx={{ flex: 1 }}
              InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }}
            />
            <FormControl size="small" sx={{ minWidth: 150 }}>
              <InputLabel>Action</InputLabel>
              <Select value={actionFilter} label="Action" onChange={(e: SelectChangeEvent) => setActionFilter(e.target.value)}>
                <MenuItem value="">All Actions</MenuItem>
                <MenuItem value="CREATE">Create</MenuItem>
                <MenuItem value="UPDATE">Update</MenuItem>
                <MenuItem value="ENABLE">Enable</MenuItem>
                <MenuItem value="DISABLE">Disable</MenuItem>
                <MenuItem value="DELETE">Delete</MenuItem>
              </Select>
            </FormControl>
          </Stack>
        </Box>
      </Card>

      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>User</TableCell>
                <TableCell>Action</TableCell>
                <TableCell>Feature Flag</TableCell>
                <TableCell>Changes</TableCell>
                <TableCell>IP Address</TableCell>
                <TableCell>Timestamp</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                [...Array(8)].map((_, i) => (
                  <TableRow key={i}>
                    {[...Array(6)].map((_, j) => <TableCell key={j}><Skeleton /></TableCell>)}
                  </TableRow>
                ))
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                    <History sx={{ fontSize: 48, color: 'text.secondary', mb: 1, display: 'block', mx: 'auto' }} />
                    <Typography color="text.secondary">No audit logs found</Typography>
                  </TableCell>
                </TableRow>
              ) : filtered.map(log => (
                <TableRow key={log.id} hover>
                  <TableCell>
                    {log.user ? (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Avatar sx={{ width: 28, height: 28, bgcolor: 'primary.dark', fontSize: '0.75rem' }}>
                          {log.user.username[0].toUpperCase()}
                        </Avatar>
                        <Typography variant="body2">{log.user.username}</Typography>
                      </Box>
                    ) : (
                      <Typography variant="caption" color="text.secondary">System</Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={log.action}
                      size="small"
                      color={ACTION_COLORS[log.action] || 'default'}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>
                    {log.feature_flag ? (
                      <Box>
                        <Typography variant="body2" fontWeight={500}>{log.feature_flag.name}</Typography>
                        <Typography variant="caption" sx={{ fontFamily: 'JetBrains Mono', color: 'primary.light' }}>
                          {log.feature_flag.key}
                        </Typography>
                      </Box>
                    ) : (
                      <Typography variant="caption" color="text.secondary">—</Typography>
                    )}
                  </TableCell>
                  <TableCell sx={{ maxWidth: 280 }}>
                    {log.old_value || log.new_value ? (
                      <Tooltip title={
                        <Box sx={{ fontFamily: 'JetBrains Mono', fontSize: '0.7rem' }}>
                          {log.old_value && <div>Before: {JSON.stringify(log.old_value)}</div>}
                          {log.new_value && <div>After: {JSON.stringify(log.new_value)}</div>}
                        </Box>
                      }>
                        <Typography variant="caption" sx={{ fontFamily: 'JetBrains Mono', color: 'text.secondary', cursor: 'help' }}>
                          {log.new_value ? JSON.stringify(log.new_value).slice(0, 60) + '...' : '—'}
                        </Typography>
                      </Tooltip>
                    ) : (
                      <Typography variant="caption" color="text.secondary">—</Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" sx={{ fontFamily: 'JetBrains Mono', color: 'text.secondary' }}>
                      {log.ip_address || '—'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" color="text.secondary">
                      {new Date(log.created_at).toLocaleString()}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </Box>
  );
}
