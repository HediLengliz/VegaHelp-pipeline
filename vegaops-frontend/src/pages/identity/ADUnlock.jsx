import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Grid,
  TextField,
  Button,
  Typography,
  Box,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import { UnlockOutlined, CheckCircleOutlined } from '@ant-design/icons';
import MainCard from '../../components/MainCard';
import identityService from '../../services/identityService';

const ADUnlock = () => {
  const [searchParams] = useSearchParams();
  const [userIdentifier, setUserIdentifier] = useState(searchParams.get('user') || '');
  const [reason, setReason] = useState('');
  const [ticketNumber, setTicketNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState(false);

  const handleUnlock = async () => {
    setConfirmDialog(false);
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      await identityService.unlockAccount({
        userIdentifier,
        reason,
        ticketNumber
      });
      setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to unlock account');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!userIdentifier.trim()) {
      setError('Please enter a username');
      return;
    }
    setConfirmDialog(true);
  };

  return (
    <Grid container spacing={3}>
      <Grid item xs={12} md={8}>
        <MainCard title="AD Account Unlock">
          <form onSubmit={handleSubmit}>
            <Grid container spacing={3}>
              <Grid item xs={12}>
                <Typography variant="body2" color="textSecondary" gutterBottom>
                  Unlock a locked Active Directory user account
                </Typography>
              </Grid>

              {error && (
                <Grid item xs={12}>
                  <Alert severity="error">{error}</Alert>
                </Grid>
              )}

              {success && (
                <Grid item xs={12}>
                  <Alert 
                    severity="success" 
                    icon={<CheckCircleOutlined />}
                  >
                    Account unlocked successfully for {userIdentifier}
                  </Alert>
                </Grid>
              )}

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  required
                  label="Username / Email / UPN"
                  value={userIdentifier}
                  onChange={(e) => setUserIdentifier(e.target.value)}
                  placeholder="e.g., john.doe or john.doe@company.com"
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Ticket Number"
                  value={ticketNumber}
                  onChange={(e) => setTicketNumber(e.target.value)}
                  placeholder="e.g., INC0012345"
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  label="Reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Reason for unlocking account..."
                />
              </Grid>

              <Grid item xs={12}>
                <Button
                  type="submit"
                  variant="contained"
                  color="primary"
                  disabled={loading || !userIdentifier.trim()}
                  startIcon={loading ? <CircularProgress size={20} /> : <UnlockOutlined />}
                  size="large"
                >
                  Unlock Account
                </Button>
              </Grid>
            </Grid>
          </form>
        </MainCard>
      </Grid>

      {/* Confirmation Dialog */}
      <Dialog open={confirmDialog} onClose={() => setConfirmDialog(false)}>
        <DialogTitle>Confirm Account Unlock</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to unlock the account for <strong>{userIdentifier}</strong>?
          </Typography>
          {ticketNumber && (
            <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
              Ticket: {ticketNumber}
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDialog(false)}>Cancel</Button>
          <Button onClick={handleUnlock} variant="contained" color="primary">
            Confirm Unlock
          </Button>
        </DialogActions>
      </Dialog>
    </Grid>
  );
};

export default ADUnlock;