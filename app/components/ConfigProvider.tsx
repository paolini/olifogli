"use client"
import React, { createContext, useContext, ReactNode } from 'react';

interface Config {
  serverName: string;
  appInstance?: string;
  olimanagerUrl?: string;
}

const ConfigContext = createContext<Config>({
  serverName: "Olifogli",
});

export const useConfig = () => useContext(ConfigContext);

export const ConfigProvider = ({ 
  children, 
  serverName, 
  appInstance,
  olimanagerUrl
}: { 
  children: ReactNode 
} & Config) => {
  return (
    <ConfigContext.Provider value={{ serverName, appInstance, olimanagerUrl }}>
      {children}
    </ConfigContext.Provider>
  );
};
