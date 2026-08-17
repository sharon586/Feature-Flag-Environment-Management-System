import { useEffect, useState } from 'react';
import {
  Box, Grid, Card, CardContent, Typography, Skeleton,
  FormControl, InputLabel, Select, MenuItem, SelectChangeEvent
} from '@mui/material';
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, Title, Tooltip, Legend, ArcElement, Filler
} from 'chart.js';
import { Bar, Line, Doughnut } from 'react-chartjs-2';
import { analyticsApi } from '../services/api';
import { DashboardStats } from '../types';

ChartJS.register(
  CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, Title, Tooltip, Legend, ArcElement, Filler
);

const chartDefaults = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { labels: { color: '#94a3b8', font: { family: 'Inter', size: 12 } } },
  },
  scales: {
    x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.05)' } },
    y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.05)' } },
  },
};

export default function AnalyticsPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [usage, setUsage] = useState<Array<{ date: string; changes: number; enables: number; disables: number }>>([]);
  const [days, setDays] = useState('7');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      analyticsApi.dashboard(),
      analyticsApi.usage({ days }),
    ]).then(([s, u]) => {
      setStats(s.data);
      setUsage(u.data);
    }).finally(() => setLoading(false));
  }, [days]);

  const envBarData = {
    labels: stats?.flags_by_environment?.map(e => e.environment) || [],
    datasets: [
      {
        label: 'Enabled',
        data: stats?.flags_by_environment?.map(e => e.enabled) || [],
        backgroundColor: 'rgba(99,102,241,0.8)',
        borderRadius: 4,
      },
      {
        label: 'Disabled',
        data: stats?.flags_by_environment?.map(e => e.disabled) || [],
        backgroundColor: 'rgba(239,68,68,0.5)',
        borderRadius: 4,
      },
    ],
  };

  const activityLineData = {
    labels: usage.map(u => u.date),
    datasets: [
      {
        label: 'Total Changes',
        data: usage.map(u => u.changes),
        borderColor: '#6366f1',
        backgroundColor: 'rgba(99,102,241,0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointBackgroundColor: '#6366f1',
      },
      {
        label: 'Enables',
        data: usage.map(u => u.enables),
        borderColor: '#22c55e',
        backgroundColor: 'rgba(34,197,94,0.05)',
        fill: false,
        tension: 0.4,
        pointRadius: 3,
      },
      {
        label: 'Disables',
        data: usage.map(u => u.disables),
        borderColor: '#f59e0b',
        backgroundColor: 'rgba(245,158,11,0.05)',
        fill: false,
        tension: 0.4,
        pointRadius: 3,
      },
    ],
  };

  const totalFlags = stats?.total_flags || 1;
  const doughnutData = {
    labels: ['Enabled', 'Disabled'],
    datasets: [{
      data: [stats?.enabled_flags || 0, stats?.disabled_flags || 0],
      backgroundColor: ['rgba(34,197,94,0.85)', 'rgba(239,68,68,0.5)'],
      borderColor: ['#22c55e', '#ef4444'],
      borderWidth: 1,
    }],
  };

  const rolloutBarData = {
    labels: stats?.rollout_stats?.map(r => r.name.length > 16 ? r.name.slice(0, 14) + '…' : r.name) || [],
    datasets: [{
      label: 'Rollout %',
      data: stats?.rollout_stats?.map(r => r.percentage) || [],
      backgroundColor: stats?.rollout_stats?.map(r => r.is_enabled ? 'rgba(99,102,241,0.8)' : 'rgba(239,68,68,0.5)') || [],
      borderRadius: 4,
    }],
  };

  if (loading) return (
    <Box>
      <Skeleton variant="text" width={200} height={40} sx={{ mb: 3 }} />
      <Grid container spacing={2}>
        {[1,2,3,4].map(i => <Grid item xs={12} md={6} key={i}><Skeleton variant="rectangular" height={280} sx={{ borderRadius: 2 }} /></Grid>)}
      </Grid>
    </Box>
  );

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h5" fontWeight={700}>Analytics</Typography>
          <Typography variant="body2" color="text.secondary">Feature flag usage and activity insights</Typography>
        </Box>
        <FormControl size="small" sx={{ minWidth: 120 }}>
          <InputLabel>Period</InputLabel>
          <Select value={days} label="Period" onChange={(e: SelectChangeEvent) => setDays(e.target.value)}>
            <MenuItem value="7">Last 7 days</MenuItem>
            <MenuItem value="14">Last 14 days</MenuItem>
            <MenuItem value="30">Last 30 days</MenuItem>
            <MenuItem value="90">Last 90 days</MenuItem>
          </Select>
        </FormControl>
      </Box>

      <Grid container spacing={2}>
        {/* Activity Line Chart */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="subtitle1" fontWeight={600} mb={2}>Activity Over Time</Typography>
              <Box sx={{ height: 260 }}>
                {usage.length > 0 ? (
                  <Line data={activityLineData} options={chartDefaults as never} />
                ) : (
                  <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Typography color="text.secondary">No activity data for this period</Typography>
                  </Box>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Doughnut */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="subtitle1" fontWeight={600} mb={2}>Flag Status Distribution</Typography>
              <Box sx={{ height: 260, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                {totalFlags > 0 ? (
                  <>
                    <Box sx={{ height: 200, width: 200 }}>
                      <Doughnut
                        data={doughnutData}
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          plugins: {
                            legend: { position: 'bottom', labels: { color: '#94a3b8', padding: 12 } },
                          },
                          cutout: '68%',
                        }}
                      />
                    </Box>
                    <Typography variant="h3" fontWeight={700} sx={{ mt: 1 }}>{totalFlags}</Typography>
                    <Typography variant="caption" color="text.secondary">Total Flags</Typography>
                  </>
                ) : (
                  <Typography color="text.secondary">No flags yet</Typography>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Flags by Environment Bar */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="subtitle1" fontWeight={600} mb={2}>Flags by Environment</Typography>
              <Box sx={{ height: 240 }}>
                {stats?.flags_by_environment && stats.flags_by_environment.length > 0 ? (
                  <Bar data={envBarData} options={{ ...chartDefaults, plugins: { ...chartDefaults.plugins, title: { display: false } } } as never} />
                ) : (
                  <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Typography color="text.secondary">No environment data</Typography>
                  </Box>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Rollout Bar Chart */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="subtitle1" fontWeight={600} mb={2}>Rollout Percentages</Typography>
              <Box sx={{ height: 240 }}>
                {stats?.rollout_stats && stats.rollout_stats.length > 0 ? (
                  <Bar
                    data={rolloutBarData}
                    options={{
                      ...chartDefaults,
                      indexAxis: 'y' as const,
                      scales: {
                        x: { ...chartDefaults.scales.x, min: 0, max: 100 },
                        y: { ...chartDefaults.scales.y },
                      },
                    } as never}
                  />
                ) : (
                  <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Typography color="text.secondary">No rollout data</Typography>
                  </Box>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
