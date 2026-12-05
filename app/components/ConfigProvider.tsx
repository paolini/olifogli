"use client"
import React, { createContext, useContext, ReactNode } from 'react';
import { DEFAULT_OLIMANAGER_OLYMPIAD } from '../lib/olimanagerOlympiad';

interface Config {
  serverName: string;
  appInstance?: string;
  olimanagerUrl?: string;
  olimanagerOlympiad: string; // id of the olympiad shown on the home page
}

const ConfigContext = createContext<Config>({
  serverName: "Olifogli",
  olimanagerOlympiad: DEFAULT_OLIMANAGER_OLYMPIAD,
});

export const useConfig = () => useContext(ConfigContext);

export const ConfigProvider = ({ 
  children, 
  serverName, 
  appInstance,
  olimanagerUrl,
  olimanagerOlympiad,
}: { 
  children: ReactNode 
} & Config) => {
  return (
    <ConfigContext.Provider value={{ serverName, appInstance, olimanagerUrl, olimanagerOlympiad }}>
      {children}
    </ConfigContext.Provider>
  );
};
