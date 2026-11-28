import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from desktop import Preferences


class PreferencesTests(unittest.TestCase):
    def test_template_survives_a_new_session(self):
        with tempfile.TemporaryDirectory() as directory, patch('desktop.APP_DATA', Path(directory)):
            Preferences().set_template('courtline')
            self.assertEqual(Preferences().get_template(), 'courtline')
            self.assertFalse((Path(directory) / 'preferences.tmp').exists())

    def test_invalid_preferences_do_not_prevent_launch(self):
        with tempfile.TemporaryDirectory() as directory, patch('desktop.APP_DATA', Path(directory)):
            self.assertEqual(Preferences().get_template(), 'classic')
            path = Path(directory) / 'preferences.json'
            for data in ['invalid', '[]', 'null']:
                path.write_text(data, encoding='utf-8')
                self.assertEqual(Preferences().get_template(), 'classic')

    def test_only_template_ids_can_be_written(self):
        with tempfile.TemporaryDirectory() as directory, patch('desktop.APP_DATA', Path(directory)):
            for value in ['../outside', None, {'path': 'outside'}, 'x' * 100]:
                with self.assertRaises(ValueError):
                    Preferences().set_template(value)
            self.assertEqual(list(Path(directory).iterdir()), [])


if __name__ == '__main__':
    unittest.main()
