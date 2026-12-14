import { DCS_PILOT_HEADER } from '@/constants/dcsHeaders';
import { fetchProxyPilotRights } from '@/repositories/proxy/ProxyRepository';
import type { Request, Response } from 'express';

export const proxyRightsList = async (req: Request, res: Response) => {
  if (!req.proxyServer) {
    return res.status(403).json([]);
  }

  const supplied = req.header(DCS_PILOT_HEADER) ?? '';
  // Legacy Lua sends a raw UCID; also accept the documented canonical base64 form.
  const decoded = Buffer.from(supplied, 'base64').toString('utf8');
  const ucid = /^[a-fA-F0-9]{32}$/.test(supplied) ? supplied
    : Buffer.from(decoded, 'utf8').toString('base64') === supplied ? decoded : '';
  if (!/^[a-fA-F0-9]{32}$/.test(ucid)) {
    return res.status(404).json([]);
  }

  const rights = await fetchProxyPilotRights(ucid);
  if (rights === null) {
    return res.status(404).json([]);
  }

  return res.status(200).json(rights);
};
