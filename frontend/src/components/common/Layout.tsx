import { useState } from 'react';
import { Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  Box, Drawer, AppBar, Toolbar, Typography, IconButton,
  List, ListItem, ListItemButton, ListItemIcon, ListItemText,
  Avatar, Menu, MenuItem, Divider, Tooltip, Badge, Chip
} from '@mui/material';
import {
  Dashboard, Flag, Cloud, People, History,
  BarChart, Menu as MenuIcon, ChevronLeft,
  Logout, Settings, AccountCircle, Notifications
} from '@mui/icons-material';
import { useAuthStore } from '../../store/authStore';

const DRAWER_WIDTH = 240;
const DRAWER_COLLAPSED = 64;

const NAV_ITEMS = [
  { label: 'Dashboard', icon: <Dashboard />, path: '/dashboard' },
  { label: 'Feature Flags', icon: <Flag />, path: '/flags' },
  { label: 'Environments', icon: <Cloud />, path: '/environments' },
  { label: 'Analytics', icon: <BarChart />, path: '/analytics' },
  { label: 'Audit Logs', icon: <History />, path: '/audit-logs' },
  { label: 'Users', icon: <People />, path: '/users' },
];

export default function Layout() {
  const [open, setOpen] = useState(true);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      {/* Sidebar */}
      <Drawer
        variant="permanent"
        sx={{
          width: open ? DRAWER_WIDTH : DRAWER_COLLAPSED,
          flexShrink: 0,
          transition: 'width 0.2s ease',
          '& .MuiDrawer-paper': {
            width: open ? DRAWER_WIDTH : DRAWER_COLLAPSED,
            boxSizing: 'border-box',
            bgcolor: '#111827',
            borderRight: '1px solid rgba(255,255,255,0.06)',
            overflow: 'hidden',
            transition: 'width 0.2s ease',
          },
        }}
      >
        {/* Logo */}
        <Box sx={{ px: 2, py: 2.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{
            width: 32, height: 32, borderRadius: 1.5,
            background: 'linear-gradient(135deg, #6366f1, #22d3ee)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}>
            <Flag sx={{ fontSize: 18, color: '#fff' }} />
          </Box>
          {open && (
            <Typography variant="subtitle1" fontWeight={700} sx={{ background: 'linear-gradient(135deg, #818cf8, #22d3ee)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              FlagControl
            </Typography>
          )}
        </Box>

        <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)', mb: 1 }} />

        {/* Nav */}
        <List sx={{ px: 1, flex: 1 }}>
          {NAV_ITEMS.map((item) => {
            const active = location.pathname.startsWith(item.path);
            return (
              <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
                <Tooltip title={open ? '' : item.label} placement="right">
                  <ListItemButton
                    component={Link}
                    to={item.path}
                    sx={{
                      borderRadius: 1.5,
                      minHeight: 44,
                      bgcolor: active ? 'rgba(99,102,241,0.15)' : 'transparent',
                      color: active ? 'primary.light' : 'text.secondary',
                      '&:hover': { bgcolor: 'rgba(99,102,241,0.1)', color: 'primary.light' },
                      px: open ? 2 : 1.5,
                      justifyContent: open ? 'flex-start' : 'center',
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: open ? 36 : 'auto', color: 'inherit', fontSize: 20 }}>
                      {item.icon}
                    </ListItemIcon>
                    {open && <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: active ? 600 : 400 }} />}
                  </ListItemButton>
                </Tooltip>
              </ListItem>
            );
          })}
        </List>

        {/* User */}
        <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)' }} />
        <Box sx={{ p: 1.5 }}>
          <ListItemButton
            onClick={(e) => setAnchorEl(e.currentTarget)}
            sx={{ borderRadius: 1.5, px: open ? 1.5 : 1, justifyContent: open ? 'flex-start' : 'center' }}
          >
            <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.dark', fontSize: '0.8rem', flexShrink: 0 }}>
              {user?.username?.[0]?.toUpperCase()}
            </Avatar>
            {open && (
              <Box sx={{ ml: 1.5, overflow: 'hidden' }}>
                <Typography variant="body2" fontWeight={500} noWrap>{user?.full_name || user?.username}</Typography>
                <Chip label={user?.role?.name || 'user'} size="small" sx={{ height: 16, fontSize: '0.6rem', mt: 0.25 }} />
              </Box>
            )}
          </ListItemButton>
        </Box>
      </Drawer>

      {/* Main */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Topbar */}
        <AppBar position="static" elevation={0} sx={{ bgcolor: '#111827', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <Toolbar sx={{ gap: 1 }}>
            <IconButton onClick={() => setOpen(!open)} size="small" sx={{ color: 'text.secondary' }}>
              {open ? <ChevronLeft /> : <MenuIcon />}
            </IconButton>
            <Box sx={{ flex: 1 }} />
            <IconButton size="small" sx={{ color: 'text.secondary' }}>
              <Badge badgeContent={0} color="error"><Notifications fontSize="small" /></Badge>
            </IconButton>
            <IconButton size="small" onClick={(e) => setAnchorEl(e.currentTarget)} sx={{ color: 'text.secondary' }}>
              <AccountCircle fontSize="small" />
            </IconButton>
          </Toolbar>
        </AppBar>

        {/* Content */}
        <Box sx={{ flex: 1, overflow: 'auto', p: 3 }}>
          <Outlet />
        </Box>
      </Box>

      {/* User Menu */}
      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
        <MenuItem disabled>
          <Typography variant="body2" color="text.secondary">{user?.email}</Typography>
        </MenuItem>
        <Divider />
        <MenuItem onClick={handleLogout}>
          <Logout fontSize="small" sx={{ mr: 1 }} /> Logout
        </MenuItem>
      </Menu>
    </Box>
  );
}
