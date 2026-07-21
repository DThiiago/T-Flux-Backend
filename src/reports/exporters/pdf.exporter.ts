import { Injectable, Logger } from '@nestjs/common';
import puppeteer from 'puppeteer';
import * as fs from 'fs';
import * as path from 'path';
import * as hbs from 'handlebars';

@Injectable()
export class PDFExporter {
  private readonly logger = new Logger(PDFExporter.name);

  async export(modulo: string, data: any[]): Promise<Buffer> {
    if (!data || data.length === 0) return Buffer.from('');

    const templatePath = path.join(
      process.cwd(),
      'src',
      'reports',
      'templates',
      'report.hbs',
    );
    let htmlTemplate = '';

    if (fs.existsSync(templatePath)) {
      htmlTemplate = fs.readFileSync(templatePath, 'utf8');
    } else {
      this.logger.warn(
        `Template not found at ${templatePath}. Using fallback.`,
      );
      htmlTemplate = `
      <html>
        <head>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #333; }
            h1 { color: #0d0e17; border-bottom: 2px solid #c5a059; padding-bottom: 10px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 12px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #0d0e17; color: white; }
            tr:nth-child(even) { background-color: #f9f9f9; }
          </style>
        </head>
        <body>
          <h1>Relatório Corporativo - {{modulo}}</h1>
          <p>Gerado em: {{dataGeracao}}</p>
          <table>
            <thead>
              <tr>
                {{#each headers}}
                <th>{{this}}</th>
                {{/each}}
              </tr>
            </thead>
            <tbody>
              {{#each data}}
              <tr>
                {{#each this}}
                <td>{{this}}</td>
                {{/each}}
              </tr>
              {{/each}}
            </tbody>
          </table>
        </body>
      </html>
      `;
    }

    const template = hbs.compile(htmlTemplate);
    const headers = Object.keys(data[0]);
    const rows = data.map((obj) => Object.values(obj));

    const html = template({
      modulo,
      dataGeracao: new Date().toLocaleString('pt-BR'),
      headers,
      data: rows,
    });

    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox'],
    });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'domcontentloaded' });
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '20px', bottom: '20px' },
    });
    await browser.close();

    return Buffer.from(pdfBuffer);
  }
}
