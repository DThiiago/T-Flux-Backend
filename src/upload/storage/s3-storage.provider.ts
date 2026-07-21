import { Injectable, Logger } from '@nestjs/common';
import { IStorageProvider } from './storage.interface';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { extname } from 'path';

@Injectable()
export class S3StorageProvider implements IStorageProvider {
  private readonly logger = new Logger(S3StorageProvider.name);
  private s3Client: S3Client;
  private bucketName: string;
  private publicUrl: string;

  constructor() {
    this.bucketName = process.env.R2_BUCKET_NAME || '';
    this.publicUrl = process.env.R2_PUBLIC_URL || '';

    this.s3Client = new S3Client({
      region: 'auto',
      endpoint: process.env.R2_ENDPOINT || '',
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
      },
    });
  }

  async upload(file: any, folder: string): Promise<string> {
    const filename = `${Date.now()}-${file.originalname.replace(/\s+/g, '_')}`;
    const key = `${folder}/${filename}`;

    try {
      await this.s3Client.send(
        new PutObjectCommand({
          Bucket: this.bucketName,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype,
        }),
      );

      this.logger.log(`Uploaded to S3/R2: ${key}`);
      return this.getUrl(key);
    } catch (error: any) {
      this.logger.error(`Error uploading to S3/R2: ${error.message}`);
      throw error;
    }
  }

  async delete(fileUrl: string): Promise<void> {
    try {
      const key = fileUrl.replace(`${this.publicUrl}/`, '');

      await this.s3Client.send(
        new DeleteObjectCommand({
          Bucket: this.bucketName,
          Key: key,
        }),
      );
      this.logger.log(`Deleted from S3/R2: ${key}`);
    } catch (error: any) {
      this.logger.error(`Error deleting from S3/R2: ${error.message}`);
    }
  }

  getUrl(key: string): string {
    if (key.startsWith('http')) return key;
    return `${this.publicUrl}/${key}`;
  }
}
