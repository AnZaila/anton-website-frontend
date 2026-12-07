import { enManage } from './en-manage';
import { enSite } from './en-site';
import { zhManage } from './zh-manage';
import { zhSite } from './zh-site';

export const zh = { ...zhSite, ...zhManage };
export const en = { ...enSite, ...enManage };
