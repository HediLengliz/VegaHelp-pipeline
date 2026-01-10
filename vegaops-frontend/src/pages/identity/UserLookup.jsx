import { useState } from 'react';
import {
  Grid,
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  Box,
  Alert,
  CircularProgress,
  Chip,
  Divider
} from '@mui/material';
import { SearchOutlined, UserOutlined } from '@ant-design/icons';
import MainCard from '../../components/MainCard';
import identityService from '../../services/identityService';

const UserLookup = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [userStatus, setUserStatus] = useState(null);

  const handleSearch = async () => {
    if (!searchTerm.trim()) {
      setError('Please enter a username, email, or UPN');
      return;
    }

    setLoading(true);
    setError(null);
    setUserStatus(null);

    try {
      const result = await identityService.getUserStatus(searchTerm);
      setUserStatus(result);
    } catch (err) {
      setError(err.response?.data?.message || 'User not found or an error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'ACTIVE': return 'success';
      case 'LOCKED': return 'error';
      case 'DISABLED': return 'default';
      case 'PASSWORD_EXPIRED': return 'warning';
      default: return 'default';
    }
  };

  return (
    <Grid container spacing={3}>
      <Grid item xs={12}>
        <MainCard title="User Lookup">
          <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
            <TextField
              fullWidth
              placeholder="Enter username, email, or UPN..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={handleKeyPress}
              InputProps={{
                startAdornment: <UserOutlined style={{ marginRight: 8, color: '#999' }} />
              }}
            />
            <Button
              variant="contained"
              onClick={handleSearch}
              disabled={loading}
              startIcon={loading ? <CircularProgress size={20} /> : <SearchOutlined />}
              sx={{ minWidth: 120 }}
            >
              Search
            </Button>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          {userStatus && (
            <Card variant="outlined">
              <CardContent>
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                      <Typography variant="h5">{userStatus.displayName}</Typography>
                      <Chip 
                        label={userStatus.status} 
                        color={getStatusColor(userStatus.status)}
                        size="small"
                      />
                      {userStatus.isLocked && (
                        <Chip label="LOCKED" color="error" size="small" />
                      )}
                      {userStatus.mfaEnabled && (
                        <Chip label="MFA Enabled" color="info" size="small" />
                      )}
                    </Box>
                  </Grid>

                  <Grid item xs={12}>
                    <Divider />
                  </Grid>

                  <Grid item xs={12} md={6}>
                    <Typography variant="body2" color="textSecondary">Username</Typography>
                    <Typography variant="body1">{userStatus.username}</Typography>
                  </Grid>

                  <Grid item xs={12} md={6}>
                    <Typography variant="body2" color="textSecondary">Email</Typography>
                    <Typography variant="body1">{userStatus.email}</Typography>
                  </Grid>

                  <Grid item xs={12} md={6}>
                    <Typography variant="body2" color="textSecondary">Department</Typography>
                    <Typography variant="body1">{userStatus.department || 'N/A'}</Typography>
                  </Grid>

                  <Grid item xs={12} md={6}>
                    <Typography variant="body2" color="textSecondary">Last Login</Typography>
                    <Typography variant="body1">
                      {userStatus.lastLogin ? new Date(userStatus.lastLogin).toLocaleString() : 'Never'}
                    </Typography>
                  </Grid>

                  <Grid item xs={12} md={6}>
                    <Typography variant="body2" color="textSecondary">Last Password Reset</Typography>
                    <Typography variant="body1">
                      {userStatus.lastPasswordReset ? new Date(userStatus.lastPasswordReset).toLocaleString() : 'Never'}
                    </Typography>
                  </Grid>

                  <Grid item xs={12} md={6}>
                    <Typography variant="body2" color="textSecondary">Lockout Time</Typography>
                    <Typography variant="body1">
                      {userStatus.lockoutTime ? new Date(userStatus.lockoutTime).toLocaleString() : 'N/A'}
                    </Typography>
                  </Grid>

                  <Grid item xs={12}>
                    <Divider sx={{ my: 2 }} />
                    <Box sx={{ display: 'flex', gap: 2 }}>
                      <Button 
                        variant="outlined" 
                        color="primary"
                        href={`/identity/ad-unlock?user=${userStatus.username}`}
                      >
                        Unlock Account
                      </Button>
                      <Button 
                        variant="outlined" 
                        color="secondary"
                        href={`/identity/password-reset?user=${userStatus.username}`}
                      >
                        Reset Password
                      </Button>
                      <Button 
                        variant="outlined"
                        href={`/identity/mfa-reset?user=${userStatus.username}`}
                      >
                        Reset MFA
                      </Button>
                      <Button 
                        variant="outlined"
                        href={`/identity/sessions?user=${userStatus.username}`}
                      >
                        Manage Sessions
                      </Button>
                    </Box>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          )}
        </MainCard>
      </Grid>
    </Grid>
  );
};

export default UserLookup;