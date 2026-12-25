import { createContext, useContext } from 'react'

/**
 * Opens any form or detail panel on top of the current page, from anywhere:
 *   const { open } = useActions()
 *   open('expense')  open('client', { client })  open('clientPanel', { id })
 * The names and their components are listed in components/Actions.jsx.
 */
export const ActionsCtx = createContext({ open: () => {} })
export const useActions = () => useContext(ActionsCtx)
