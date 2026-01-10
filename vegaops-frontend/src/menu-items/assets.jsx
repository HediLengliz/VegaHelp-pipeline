import { 
  LaptopOutlined, 
  DesktopOutlined,
  SafetyOutlined 
} from '@ant-design/icons';

const assets = {
  id: 'group-assets',
  title: 'Asset Management',
  type: 'group',
  children: [
    {
      id: 'all-assets',
      title: 'All Assets',
      type: 'item',
      url: '/assets/all',
      icon: LaptopOutlined
    },
    {
      id: 'asset-classification',
      title: 'Classification',
      type: 'item',
      url: '/assets/classification',
      icon: DesktopOutlined
    },
    {
      id: 'bitlocker',
      title: 'BitLocker Keys',
      type: 'item',
      url: '/assets/bitlocker',
      icon: SafetyOutlined
    }
  ]
};

export default assets;