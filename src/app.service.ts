import { readFileSync } from 'node:fs';
import { Injectable } from '@nestjs/common';

import { AppConfigService, Environment } from 'infrastructure/config';

interface PackageInfo {
  name: string;
  description: string;
  version: string;
  author: string;
}

export interface AppInfo extends PackageInfo {
  displayName: string;
  status: 'ok';
  environment: Environment;
  uptimeSeconds: number;
  timestamp: string;
}

@Injectable()
export class AppService {
  private readonly packageInfo = JSON.parse(readFileSync('package.json', 'utf8')) as PackageInfo;

  constructor(private readonly config: AppConfigService) {}

  getInfo(): AppInfo {
    const { name, description, version, author } = this.packageInfo;
    return {
      name,
      displayName: toDisplayName(name),
      description,
      version,
      author,
      status: 'ok',
      environment: this.config.get('NODE_ENV'),
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }
}

/** `orders-api` → `Orders Api` */
function toDisplayName(name: string): string {
  return name
    .split(/[-_]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
