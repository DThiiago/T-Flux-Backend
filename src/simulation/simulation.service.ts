import { Injectable } from '@nestjs/common';

@Injectable()
export class SimulationService {
  async calcular21x(valor: number, userId: string) {
    // Motor de cálculo simulado
    const resultado = [];
    const taxaBase = 0.02; // 2%
    for (let i = 1; i <= 21; i++) {
      const taxaFinal = taxaBase + i * 0.015;
      const valorFinal = valor * (1 + taxaFinal);
      resultado.push({
        parcela: i,
        valorParcela: valorFinal / i,
        valorTotal: valorFinal,
        taxa: taxaFinal * 100,
      });
    }
    return { simulacoes: resultado };
  }
}
