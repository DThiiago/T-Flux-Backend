import { Injectable } from '@nestjs/common';
import * as ExcelJS from 'exceljs';

@Injectable()
export class ExcelExporter {
  async export(data: any[]): Promise<Buffer> {
    if (!data || data.length === 0) return Buffer.from('');

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Relatório');
    const headers = Object.keys(data[0]);

    sheet.columns = headers.map((h) => ({
      header: h.toUpperCase(),
      key: h,
      width: 25,
    }));

    // Header styling
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0D0E17' },
    };

    data.forEach((row) => {
      sheet.addRow(row);
    });

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }
}
