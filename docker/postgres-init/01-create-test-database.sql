-- Runs once, when the data volume is created. Tests get their own database so
-- they can never touch development data.
CREATE DATABASE checkout_test;
