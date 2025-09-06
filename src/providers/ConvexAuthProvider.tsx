import { ConvexAuthProvider } from "@convex-dev/auth/react";
import React from "react";
import { ConvexReactClient } from "convex/react";
 
const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL as string);
 
export default function ({children}: {children?: React.ReactNode}){
    return <ConvexAuthProvider client={convex}>
     {children}
    </ConvexAuthProvider>
}