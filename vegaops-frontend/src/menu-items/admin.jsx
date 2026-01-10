import { 
  AuditOutlined, 
  SettingOutlined,
  TeamOutlined 
} from '@ant-design/icons';

const admin = {
  id: 'group-admin',
  title: 'Administration',
  type: 'group',
  children: [
    {
      id: 'audit-logs',
      title: 'Audit Logs',
      type: 'item',
      url: '/admin/audit-logs',
      icon: AuditOutlined
    },
    {
      id: 'users',
      title: 'Portal Users',
      type: 'item',
      url: '/admin/users',
      icon: TeamOutlined
    },
    {
      id: 'settings',
      title: 'Settings',
      type: 'item',
      url: '/admin/settings',
      icon: SettingOutlined
    }
  ]
};

export default admin;