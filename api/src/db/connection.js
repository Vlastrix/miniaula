import { Sequelize } from 'sequelize';
import { config } from '../config.js';

export const db = new Sequelize(config.databaseUrl, {
  dialect: 'postgres',
  logging: false,
  define: { timestamps: true, createdAt: 'creadoEn', updatedAt: 'actualizadoEn' },
});
