"use client"
import ApolloProviderClient from '@/app/ApolloProviderClient'

import NavBar from '@/app/components/NavBar' 
import Splash from '@/app/components/Splash'
import { BreadcrumbsProvider } from '@/app/components/BreadcrumbsProvider'
import packageJson from '../package.json'

const version = packageJson.version

export default function Page() {
  // Same layout as Page: the navbar stays fixed, the content scrolls below it.
  return <div className="page-wrapper">
    <ApolloProviderClient>
      <BreadcrumbsProvider>
        <NavBar />
        <div className="page-content">
          <Splash />
        </div>
      </BreadcrumbsProvider>
    </ApolloProviderClient>
  </div>
}
