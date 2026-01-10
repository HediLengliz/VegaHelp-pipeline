import { use } from 'react';
import ConfigContext from 'contexts/ConfigContext';

export default function useConfig() {
  const context = use(ConfigContext);

  if (!context) throw new Error('useConfig must be use inside ConfigProvider');

  return context;
}
