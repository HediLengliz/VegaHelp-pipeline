import { createContext, useContext, useState } from "react";

// Default configuration
const initialState = {
  fontFamily: `'Public Sans', sans-serif`,
  borderRadius: 8,
  themeDirection: "ltr",
  presetColor: "default",
  mode: "light",
  container: true,
  miniDrawer: false,
};

const ConfigContext = createContext(initialState);

export const ConfigProvider = ({ children }) => {
  const [config, setConfig] = useState(initialState);

  const onChangeContainer = () => {
    setConfig({ ...config, container: !config.container });
  };

  const onChangeMode = (mode) => {
    setConfig({ ...config, mode });
  };

  const onChangePresetColor = (presetColor) => {
    setConfig({ ...config, presetColor });
  };

  const onChangeDirection = (themeDirection) => {
    setConfig({ ...config, themeDirection });
  };

  const onChangeMiniDrawer = (miniDrawer) => {
    setConfig({ ...config, miniDrawer });
  };

  const onChangeFontFamily = (fontFamily) => {
    setConfig({ ...config, fontFamily });
  };

  const onChangeBorderRadius = (borderRadius) => {
    setConfig({ ...config, borderRadius });
  };

  return (
    <ConfigContext.Provider
      value={{
        ...config,
        onChangeContainer,
        onChangeMode,
        onChangePresetColor,
        onChangeDirection,
        onChangeMiniDrawer,
        onChangeFontFamily,
        onChangeBorderRadius,
      }}
    >
      {children}
    </ConfigContext.Provider>
  );
};

export const useConfig = () => {
  const context = useContext(ConfigContext);
  if (!context) {
    throw new Error("useConfig must be used within ConfigProvider");
  }
  return context;
};

export default ConfigContext;
