import { Injectable } from '@nestjs/common';
import { Parser } from 'json2csv';

@Injectable()
export class CSVExporter {
  async export(data: any[]): Promise<Buffer> {
    if (!data || data.length === 0) return Buffer.from('');

    const parser = new Parser();
    const csv = parser.parse(data);
    return Buffer.from(csv);
  }
}
