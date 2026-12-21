export const up = (pgm) => {
  pgm.createTable('documents', {
    id: { type: 'VARCHAR(50)', primaryKey: true },
    user_id: {
      type: 'VARCHAR(50)', notNull: true, references: 'users', onDelete: 'CASCADE',
    },
    // nama berkas di disk (dibuat server, unik)
    filename: { type: 'TEXT', notNull: true },
    // nama asli berkas dari komputer pengguna
    original_name: { type: 'TEXT', notNull: true },
    mime_type: { type: 'VARCHAR(100)', notNull: true },
    size: { type: 'INTEGER', notNull: true },
    created_at: { type: 'TIMESTAMP', notNull: true, default: pgm.func('current_timestamp') },
  });

  pgm.createIndex('documents', 'user_id');
};

export const down = (pgm) => {
  pgm.dropTable('documents');
};
