import { useEffect, useState } from 'react';
import {
  Box, Grid, Card, CardContent, Typography, LinearProgress,
  Chip, Skeleton, Avatar, List, ListItem, ListItemText, ListItemAvatar
} from '@mui/material';
import { Flag, Cloud, People, TrendingUp, CheckCircle, Cancel, Update } from '@mui/icons-material';
import { analyticsApi } from '../services/api';
import { DashboardStats } from '../types';

function StatCard({ title, value, icon, color, subtitle }: {
  title: string; value: number | string; icon: React.ReactNode;
  color: string; subtitle?: string;
}) {
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ p: 2.5 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box>
            <Typography variant="caption" color="text.secondary" textTransform="uppercase" letterSpacing="0.05em">
              {title}
            </Typography>
            <Typography variant="h4" fontWeight={700} mt={0.5}>{value}</Typography>
            {subtitle && <Typography variant="caption" color="text.secondary">{subtitle}</Typography>}
          </Box>
          <Avatar sx={{ bgcolor: `${color}22`, color, width: 44, height: 44 }}>
            {icon}
          </Avatar>
        </Box>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsApi.dashboard()
      .then(res => setStats(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <Box>
      <Skeleton variant="text" width={200} height={40} sx={{ mb: 3 }} />
      <Grid container spacing={2}>
        {[1,2,3,4,5,6].map(i => <Grid item xs={12} sm={6} md={4} key={i}><Skeleton variant="rectangular" height={100} sx={{ borderRadius: 2 }} /></Grid>)}
      </Grid>
    </Box>
  );

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" fontWeight={700}>Dashboard</Typography>
        <Typography variant="body2" color="text.secondary">System overview and feature flag statistics</Typography>
      </Box>

      {/* Stat Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={4}>
          <StatCard title="Total Flags" value={stats?.total_flags ?? 0} icon={<Flag />} color="#6366f1" />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <StatCard title="Active Flags" value={stats?.enabled_flags ?? 0} icon={<CheckCircle />} color="#22c55e" subtitle={`${stats?.disabled_flags ?? 0} disabled`} />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <StatCard title="Environments" value={stats?.total_environments ?? 0} icon={<Cloud />} color="#22d3ee" />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <StatCard title="Users" value={stats?.total_users ?? 0} icon={<People />} color="#f59e0b" />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <StatCard title="Recent Changes" value={stats?.recent_changes ?? 0} icon={<Update />} color="#a855f7" subtitle="Last 24 hours" />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <StatCard title="Rollout Active" value={stats?.rollout_stats?.length ?? 0} icon={<TrendingUp />} color="#ef4444" />
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        {/* Flags by Environment */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="subtitle1" fontWeight={600} mb={2}>Flags by Environment</Typography>
              {stats?.flags_by_environment?.map((env) => (
                <Box key={env.slug} sx={{ mb: 2 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: env.color }} />
                      <Typography variant="body2" fontWeight={500}>{env.environment}</Typography>
                    </Box>
                    <Typography variant="caption" color="text.secondary">
                      {env.enabled}/{env.total} enabled
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={env.total > 0 ? (env.enabled / env.total) * 100 : 0}
                    sx={{ height: 6, '& .MuiLinearProgress-bar': { bgcolor: env.color } }}
                  />
                </Box>
              ))}
              {(!stats?.flags_by_environment || stats.flags_by_environment.length === 0) && (
                <Typography variant="body2" color="text.secondary" textAlign="center" py={2}>No environments yet</Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Rollout Stats */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="subtitle1" fontWeight={600} mb={2}>Active Rollouts</Typography>
              <List disablePadding>
                {stats?.rollout_stats?.map((r) => (
                  <ListItem key={r.key} disablePadding sx={{ mb: 1, p: 1.5, bgcolor: 'rgba(255,255,255,0.03)', borderRadius: 1.5 }}>
                    <ListItemAvatar sx={{ minWidth: 40 }}>
                      <Avatar sx={{ width: 32, height: 32, bgcolor: r.is_enabled ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)', color: r.is_enabled ? 'success.main' : 'error.main', fontSize: 14 }}>
                        {r.is_enabled ? <CheckCircle fontSize="small" /> : <Cancel fontSize="small" />}
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={<Typography variant="body2" fontWeight={500}>{r.name}</Typography>}
                      secondary={<Chip label={r.key} size="small" sx={{ height: 18, fontSize: '0.65rem', mt: 0.25, fontFamily: 'JetBrains Mono' }} />}
                    />
                    <Box sx={{ textAlign: 'right' }}>
                      <Typography variant="h6" fontWeight={700} color="primary.light">{r.percentage}%</Typography>
                      <LinearProgress variant="determinate" value={r.percentage} sx={{ width: 60, height: 4, mt: 0.5 }} />
                    </Box>
                  </ListItem>
                ))}
                {(!stats?.rollout_stats || stats.rollout_stats.length === 0) && (
                  <Typography variant="body2" color="text.secondary" textAlign="center" py={2}>No active rollouts</Typography>
                )}
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
