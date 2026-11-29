import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from desktop import Preferences


class PreferencesTests(unittest.TestCase):
    def test_layout_survives_template_changes_and_new_session(self):
        with tempfile.TemporaryDirectory() as directory, patch('desktop.APP_DATA', Path(directory)):
            layout={'hardwood:school-logo:jackson':[12, -8], 'hardwood:competition':[-4, 3]}
            Preferences().set_layout(layout)
            Preferences().set_template('hardwood')
            self.assertEqual(Preferences().get_layout(), layout)
            self.assertFalse((Path(directory) / 'layouts.tmp').exists())

    def test_corrupt_or_unbounded_layouts_are_rejected(self):
        with tempfile.TemporaryDirectory() as directory, patch('desktop.APP_DATA', Path(directory)):
            for value in [[], None, {'x':[float('nan'),0]}, {'x':[0,2000]}, {'x':['1',2]}, {'x':[True,2]}]:
                with self.assertRaises(ValueError):Preferences().set_layout(value)
                (Path(directory) / 'layouts.json').write_text(json.dumps(value))
                self.assertEqual(Preferences().get_layout(), {})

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
