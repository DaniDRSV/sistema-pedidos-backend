
const Address = require('../../domain/entities/Address');
const IAddressRepository = require('../../domain/repositories/IAddressRepository');
const pool = require('./postgres');

class AddressRepositoryPG extends IAddressRepository {
  async findAllByUserId(userId) {
    const { rows } = await pool.query(
      `SELECT id, title, address_line, city, is_default, created_at
       FROM client_addresses
       WHERE user_id = $1
       ORDER BY is_default DESC, created_at ASC, id ASC`,
      [userId]
    );

    return rows.map(row => new Address(this.mapToEntity(row)));
  }

  async findById(id, userId) {
    const { rows } = await pool.query(
      `SELECT id, title, address_line, city, is_default, created_at
       FROM client_addresses
       WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );

    return rows.length
      ? new Address(this.mapToEntity(rows[0]))
      : null;
  }

  async countByUserId(userId) {
    const { rows } = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM client_addresses
       WHERE user_id = $1`,
      [userId]
    );

    return rows[0].total;
  }

  async create(userId, { title, addressLine, city, isDefault }) {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      // Bloquea al usuario para evitar altas concurrentes
      // que superen el límite de cinco direcciones.
      await client.query(
        'SELECT id FROM users WHERE id = $1 FOR UPDATE',
        [userId]
      );

      const { rows: countRows } = await client.query(
        `SELECT COUNT(*)::int AS total
         FROM client_addresses
         WHERE user_id = $1`,
        [userId]
      );

      if (countRows[0].total >= 5) {
        await client.query('ROLLBACK');
        return { limitReached: true };
      }

      const shouldBeDefault =
        Boolean(isDefault) || countRows[0].total === 0;

      if (shouldBeDefault) {
        await client.query(
          `UPDATE client_addresses
           SET is_default = false
           WHERE user_id = $1`,
          [userId]
        );
      }

      const { rows } = await client.query(
        `INSERT INTO client_addresses
          (user_id, title, address_line, city, is_default)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, title, address_line, city, is_default, created_at`,
        [userId, title, addressLine, city, shouldBeDefault]
      );

      await client.query('COMMIT');

      return new Address(this.mapToEntity(rows[0]));
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async update(id, userId, { title, addressLine, city, isDefault }) {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      await client.query(
        'SELECT id FROM users WHERE id = $1 FOR UPDATE',
        [userId]
      );

      const { rows: existingRows } = await client.query(
        `SELECT id, title, address_line, city, is_default, created_at
         FROM client_addresses
         WHERE id = $1 AND user_id = $2
         FOR UPDATE`,
        [id, userId]
      );

      if (!existingRows.length) {
        await client.query('ROLLBACK');
        return null;
      }

      const current = existingRows[0];

      const nextIsDefault = isDefault === undefined
        ? current.is_default
        : isDefault;

      if (nextIsDefault) {
        await client.query(
          `UPDATE client_addresses
           SET is_default = false
           WHERE user_id = $1 AND id <> $2`,
          [userId, id]
        );
      }

      const { rows } = await client.query(
        `UPDATE client_addresses
         SET title = $3,
             address_line = $4,
             city = $5,
             is_default = $6
         WHERE id = $1 AND user_id = $2
         RETURNING id, title, address_line, city, is_default, created_at`,
        [id, userId, title, addressLine, city, nextIsDefault]
      );

      await client.query('COMMIT');

      return new Address(this.mapToEntity(rows[0]));
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async delete(id, userId) {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      await client.query(
        'SELECT id FROM users WHERE id = $1 FOR UPDATE',
        [userId]
      );

      const { rows } = await client.query(
        `DELETE FROM client_addresses
         WHERE id = $1 AND user_id = $2
         RETURNING id, is_default`,
        [id, userId]
      );

      if (!rows.length) {
        await client.query('ROLLBACK');
        return false;
      }

      // Si eliminamos la predeterminada, promovemos otra.
      if (rows[0].is_default) {
        await client.query(
          `UPDATE client_addresses
           SET is_default = true
           WHERE id = (
             SELECT id
             FROM client_addresses
             WHERE user_id = $1
             ORDER BY created_at ASC, id ASC
             LIMIT 1
           )
           AND user_id = $1`,
          [userId]
        );
      }

      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  mapToEntity(row) {
    return {
      id: row.id,
      title: row.title,
      addressLine: row.address_line,
      city: row.city,
      isDefault: row.is_default,
      createdAt: row.created_at
    };
  }
}

module.exports = AddressRepositoryPG;
