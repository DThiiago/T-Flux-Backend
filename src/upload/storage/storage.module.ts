import { Module } from '@nestjs/common';
import { STORAGE_PROVIDER } from './storage.interface';
import { LocalStorageProvider } from './local-storage.provider';
import { S3StorageProvider } from './s3-storage.provider';

@Module({
  providers: [
    {
      provide: STORAGE_PROVIDER,
      useFactory: () => {
        if (process.env.STORAGE_PROVIDER === 's3') {
          return new S3StorageProvider();
        }
        return new LocalStorageProvider();
      },
    },
  ],
  exports: [STORAGE_PROVIDER],
})
export class StorageModule {}
