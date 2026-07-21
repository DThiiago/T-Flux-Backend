import { Injectable, Logger } from '@nestjs/common';
import { IStorageProvider } from './storage.interface';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class LocalStorageProvider implements IStorageProvider {
  private readonly logger = new Logger(LocalStorageProvider.name);
  private readonly baseDir = path.join(process.cwd(), 'uploads');

  constructor() {
    if (!fs.existsSync(this.baseDir)) {
      fs.mkdirSync(this.baseDir, { recursive: true });
    }
  }

  async upload(file: any, folder: string): Promise<string> {
    const targetDir = path.join(this.baseDir, folder);
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    const safeName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    const filename = `${Date.now()}-${safeName}`;
    const filePath = path.join(targetDir, filename);

    fs.writeFileSync(filePath, file.buffer);
    this.logger.log(`File saved locally: ${filePath}`);

    return `/uploads/${folder}/${filename}`;
  }

  async delete(fileUrl: string): Promise<void> {
    try {
      const relativePath = fileUrl.replace('/uploads/', '');
      const filePath = path.join(this.baseDir, relativePath);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        this.logger.log(`File deleted: ${filePath}`);
      }
    } catch (err) {
      this.logger.error(`Error deleting file: ${fileUrl}`, err?.message);
    }
  }

  getUrl(key: string): string {
    return `/uploads/${key}`;
  }
}
