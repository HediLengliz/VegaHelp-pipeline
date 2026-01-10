import { 
  UserOutlined, 
  UnlockOutlined, 
  KeyOutlined, 
  MobileOutlined,
  LogoutOutlined 
} from '@ant-design/icons';

const identity = {
  id: 'group-identity',
  title: 'Identity Management',
  type: 'group',
  children: [
    {
      id: 'user-lookup',
      title: 'User Lookup',
      type: 'item',
      url: '/identity/user-lookup',
      icon: UserOutlined
    },
    {
      id: 'ad-unlock',
      title: 'AD Unlock',
      type: 'item',
      url: '/identity/ad-unlock',
      icon: UnlockOutlined
    },
    {
      id: 'password-reset',
      title: 'Password Reset',
      type: 'item',
      url: '/identity/password-reset',
      icon: KeyOutlined
    },
    {
      id: 'mfa-reset',
      title: 'MFA Reset',
      type: 'item',
      url: '/identity/mfa-reset',
      icon: MobileOutlined
    },
    {
      id: 'session-management',
      title: 'Session Management',
      type: 'item',
      url: '/identity/sessions',
      icon: LogoutOutlined
    }
  ]
};

export default identity;