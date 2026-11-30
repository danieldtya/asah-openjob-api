export const up = (pgm) => {
  pgm.createTable('bookmarks', {
    id: { type: 'VARCHAR(50)', primaryKey: true },
    user_id: {
      type: 'VARCHAR(50)', notNull: true, references: 'users', onDelete: 'CASCADE',
    },
    job_id: {
      type: 'VARCHAR(50)', notNull: true, references: 'jobs', onDelete: 'CASCADE',
    },
    created_at: { type: 'TIMESTAMP', notNull: true, default: pgm.func('current_timestamp') },
  });

  pgm.addConstraint('bookmarks', 'unique_bookmark_user_id_and_job_id', 'UNIQUE(user_id, job_id)');
};

export const down = (pgm) => {
  pgm.dropTable('bookmarks');
};
