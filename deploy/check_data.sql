-- Reads only, changes nothing. Run in phpMyAdmin BEFORE and AFTER an upgrade and compare.
-- After the first visit "unpaid bills" may go up (missed months get their bills). No other line may go down.
SELECT 'clients' AS item, COUNT(*) AS how_many, NULL AS total FROM clients
UNION ALL SELECT 'services', COUNT(*), NULL FROM services
UNION ALL SELECT 'client services', COUNT(*), SUM(amount) FROM subscriptions
UNION ALL SELECT 'paid payments', COUNT(*), SUM(amount) FROM payments WHERE status = 'paid'
UNION ALL SELECT 'unpaid bills', COUNT(*), SUM(amount) FROM payments WHERE status = 'pending'
UNION ALL SELECT 'work history', COUNT(*), NULL FROM service_activities
UNION ALL SELECT 'users', COUNT(*), NULL FROM users;
