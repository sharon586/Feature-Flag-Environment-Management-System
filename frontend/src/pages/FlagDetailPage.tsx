import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Card, CardContent, Typography, Button, Chip, Switch, Slider,
  Grid, Divider, LinearProgress, Stack, TextField, IconButton, Tooltip, Alert
} from '@mui/material';
import { ArrowBack, Save, Delete, ContentCopy } from '@mui/icons-material';
import { flagsApi } from '../services/api';
import { FeatureFlag } from '../types';

export default function FlagDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [flag, setFlag] = useState<FeatureFlag | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [rollout, setRollout] = useState(0);
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (!id) return;
    flagsApi.get(Number(id)).then(res => {
      setFlag(res.data);
      setRollout(res.data.rollout_percentage);
      setDescription(res.data.description || '');
    }).finally(() => setLoading(false));
  }, [id]);

  const handleSave = async () => {
    if (!flag) return;
    setSaving(true);
    try {
      const res = await flagsApi.update(flag.id, { description, rollout_percentage: rollout });
      setFlag(res.data);
      setSuccess('Changes saved successfully');
      setTimeout(() => setSuccess(''), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async () => {
    if (!flag) return;
    const res = await flagsApi.toggle(flag.id);
    setFlag(res.data);
  };

  if (loading) return <Box p={3}><Typography>Loading...</Typography></Box>;
  if (!flag) return <Box p={3}><Typography>Flag not found</Typography></Box>;

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <IconButton onClick={() => navigate('/flags')} size="small">
          <ArrowBack />
        </IconButton>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h5" fontWeight={700}>{flag.name}</Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
            <Typography variant="caption" sx={{ fontFamily: 'JetBrains Mono', color: 'primary.light', bgcolor: 'rgba(99,102,241,0.1)', px: 1, py: 0.25, borderRadius: 1 }}>
              {flag.key}
            </Typography>
            <Tooltip title="Copy key">
              <IconButton size="small" onClick={() => navigator.clipboard.writeText(flag.key)}>
                <ContentCopy sx={{ fontSize: 14 }} />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
        <Button variant="outlined" startIcon={<Save />} onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save Changes'}
        </Button>
      </Box>

      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      <Grid container spacing={2}>
        {/* Main Controls */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle1" fontWeight={600} mb={2}>Configuration</Typography>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 2, bgcolor: 'rgba(255,255,255,0.03)', borderRadius: 1.5, mb: 2 }}>
                <Box>
                  <Typography variant="body2" fontWeight={500}>Flag Status</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {flag.is_enabled ? 'Flag is currently active' : 'Flag is disabled'}
                  </Typography>
                </Box>
                <Switch checked={flag.is_enabled} onChange={handleToggle} color="success" />
              </Box>

              <Box sx={{ mb: 3 }}>
                <Typography variant="body2" fontWeight={500} mb={1}>
                  Rollout Percentage: <strong style={{ color: '#818cf8' }}>{rollout}%</strong>
                </Typography>
                <Slider
                  value={rollout}
                  onChange={(_, v) => setRollout(v as number)}
                  min={0} max={100} step={1}
                  marks={[{value:0,label:'0%'},{value:25,label:'25%'},{value:50,label:'50%'},{value:75,label:'75%'},{value:100,label:'100%'}]}
                />
                <LinearProgress variant="determinate" value={rollout} sx={{ mt: 1, height: 8, borderRadius: 4 }} />
              </Box>

              <TextField
                label="Description"
                fullWidth multiline rows={3}
                value={description}
                onChange={e => setDescription(e.target.value)}
              />
            </CardContent>
          </Card>
        </Grid>

        {/* Meta info */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle1" fontWeight={600} mb={2}>Details</Typography>
              <Stack spacing={2}>
                <Box>
                  <Typography variant="caption" color="text.secondary">Environment</Typography>
                  {flag.environment && (
                    <Box sx={{ mt: 0.5 }}>
                      <Chip label={flag.environment.name} size="small" sx={{ bgcolor: `${flag.environment.color}22`, color: flag.environment.color, fontWeight: 500 }} />
                    </Box>
                  )}
                </Box>
                <Divider />
                <Box>
                  <Typography variant="caption" color="text.secondary">Tags</Typography>
                  <Stack direction="row" spacing={0.5} flexWrap="wrap" mt={0.5}>
                    {flag.tags?.map(tag => <Chip key={tag} label={tag} size="small" />) || <Typography variant="caption">None</Typography>}
                  </Stack>
                </Box>
                <Divider />
                <Box>
                  <Typography variant="caption" color="text.secondary">Created</Typography>
                  <Typography variant="body2">{new Date(flag.created_at).toLocaleString()}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Last Updated</Typography>
                  <Typography variant="body2">{new Date(flag.updated_at).toLocaleString()}</Typography>
                </Box>
                {flag.scheduled_enable_at && (
                  <Box>
                    <Typography variant="caption" color="text.secondary">Scheduled Enable</Typography>
                    <Typography variant="body2">{new Date(flag.scheduled_enable_at).toLocaleString()}</Typography>
                  </Box>
                )}
              </Stack>
            </CardContent>
          </Card>

          {/* Integration snippet */}
          <Card sx={{ mt: 2 }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle1" fontWeight={600} mb={1}>Integration</Typography>
              <Typography variant="caption" color="text.secondary" display="block" mb={1}>Evaluate this flag in your code:</Typography>
              <Box sx={{ bgcolor: 'rgba(0,0,0,0.4)', borderRadius: 1, p: 1.5, fontFamily: 'JetBrains Mono', fontSize: '0.7rem', color: '#22d3ee', overflow: 'auto' }}>
                {`POST /api/v1/flags/evaluate\n{\n  "key": "${flag.key}",\n  "environment_slug": "${flag.environment?.slug || 'production'}",\n  "user_id": 123\n}`}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
