export const up = (pgm) => {
  pgm.createTable('jobs', {
    id: { type: 'VARCHAR(50)', primaryKey: true },
    company_id: {
      type: 'VARCHAR(50)', notNull: true, references: 'companies', onDelete: 'CASCADE',
    },
    category_id: {
      type: 'VARCHAR(50)', notNull: true, references: 'categories', onDelete: 'CASCADE',
    },
    title: { type: 'TEXT', notNull: true },
    description: { type: 'TEXT' },
    job_type: { type: 'VARCHAR(20)' },
    experience_level: { type: 'VARCHAR(20)' },
    location_type: { type: 'VARCHAR(20)' },
    location_city: { type: 'TEXT' },
    salary_min: { type: 'BIGINT' },
    salary_max: { type: 'BIGINT' },
    is_salary_visible: { type: 'BOOLEAN', notNull: true, default: true },
    status: { type: 'VARCHAR(10)', notNull: true, default: 'open' },
    created_at: { type: 'TIMESTAMP', notNull: true, default: pgm.func('current_timestamp') },
    updated_at: { type: 'TIMESTAMP', notNull: true, default: pgm.func('current_timestamp') },
  });

  pgm.createIndex('jobs', 'company_id');
  pgm.createIndex('jobs', 'category_id');
};

export const down = (pgm) => {
  pgm.dropTable('jobs');
};
