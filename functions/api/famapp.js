import { handleFamapp } from '../../worker.js'

export const onRequest = ({ request, env }) => handleFamapp(request, env)
