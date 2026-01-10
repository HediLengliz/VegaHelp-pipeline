import { 
  FileTextOutlined, 
  PlusOutlined,
  UnorderedListOutlined 
} from '@ant-design/icons';

const tickets = {
  id: 'group-tickets',
  title: 'Tickets',
  type: 'group',
  children: [
    {
      id: 'all-tickets',
      title: 'All Tickets',
      type: 'item',
      url: '/tickets/all',
      icon: UnorderedListOutlined
    },
    {
      id: 'create-ticket',
      title: 'Create Ticket',
      type: 'item',
      url: '/tickets/create',
      icon: PlusOutlined
    },
    {
      id: 'my-tickets',
      title: 'My Tickets',
      type: 'item',
      url: '/tickets/my',
      icon: FileTextOutlined
    }
  ]
};

export default tickets;