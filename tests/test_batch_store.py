import base64
import tempfile
from pathlib import Path
import unittest
import uuid
from batch_store import BatchStore


class BatchStoreTests(unittest.TestCase):
    def test_delete_only_selected_batch_and_invalidate_cached_games(self):
        with tempfile.TemporaryDirectory() as root:
            store = BatchStore(root)
            game = {'id':str(uuid.uuid4()), 'snapshot':{}}
            selected = {'version':1, 'id':str(uuid.uuid4()), 'name':'Week', 'games':[game]}
            other = {**selected, 'id':str(uuid.uuid4()), 'games':[]}
            store.save(other)
            store.save(selected)
            with self.assertRaises(ValueError):
                store.delete('../other')
            self.assertEqual(len(store.list()), 2)
            store.delete(selected['id'])
            with self.assertRaises(ValueError):
                store.save_changes({**selected, 'games':[game['id']]})
            reopened = BatchStore(root)
            self.assertEqual([b['id'] for b in reopened.list()], [other['id']])
            self.assertEqual(reopened.load(other['id']), other)
            reopened.delete(other['id'])
            self.assertEqual(reopened.list(), [])

    def test_durable_batch_and_independent_game_snapshots(self):
        with tempfile.TemporaryDirectory() as root:
            store=BatchStore(root)
            data={'version':1,'id':str(uuid.uuid4()),'name':'Week 1','games':[
                {'id':str(uuid.uuid4()),'snapshot':{'offsets':{'logo':[10,4]}}},
                {'id':str(uuid.uuid4()),'snapshot':{'offsets':{'logo':[-8,0]}}}]}
            store.save(data)
            restored=BatchStore(root).load(data['id'])
            self.assertEqual(restored,data)
            self.assertEqual(store.list()[0]['count'],2)
            data['games'][1]['snapshot']['offsets']['logo'][0]=25
            self.assertEqual(store.load(data['id'])['games'][0]['snapshot']['offsets']['logo'],[10,4])
            self.assertFalse(list(Path(root).glob('*.tmp')))

    def test_incremental_saves_reuse_games_and_preserve_atomicity(self):
        with tempfile.TemporaryDirectory() as root:
            store = BatchStore(root)
            a, b = [{'id':str(uuid.uuid4()), 'snapshot':{'logo':'art'*1000}} for _ in range(2)]
            data = {'id':str(uuid.uuid4()), 'version':1, 'name':'Week', 'games':[a,b]}
            store.save(data)
            updated = {**b, 'snapshot':{'sport':'SOCCER'}}
            store.save_changes({**data, 'games':[updated,a['id']]})
            for invalid in [[a['id'],a['id']], [str(uuid.uuid4())], [a['id'], None]]:
                with self.assertRaises(ValueError):
                    store.save_changes({**data, 'games':invalid})
            with self.assertRaises(ValueError):
                store.save_changes({**data, 'id':str(uuid.uuid4()), 'games':[a['id']]})
            reopened = BatchStore(root)
            self.assertEqual(reopened.load(data['id'])['games'], [updated,a])
            reopened.save_changes({**data, 'games':[a['id']]})
            self.assertEqual(store.load(data['id'])['games'], [a])

    def test_invalid_batch_does_not_replace_valid_batch(self):
        with tempfile.TemporaryDirectory() as root:
            store=BatchStore(root)
            data={'version':1,'id':str(uuid.uuid4()),'name':'Week 1','games':[]}
            store.save(data)
            with self.assertRaises(ValueError):store.save({**data,'name':''})
            self.assertEqual(store.load(data['id'])['name'],'Week 1')
            with self.assertRaises(ValueError):store.load('../other')

    def test_exports_stay_in_selected_folder_and_never_overwrite(self):
        with tempfile.TemporaryDirectory() as root:
            store=BatchStore(Path(root)/'batches')
            target=store.begin_export(root,'Test batch')
            another=store.begin_export(root,'Test batch')
            self.assertEqual(Path(target['path']).name,'Test batch')
            self.assertEqual(Path(another['path']).name,'Test batch (2)')
            content=base64.b64encode(b'example').decode()
            store.write_export(target['token'],'001_game.png',content)
            with self.assertRaises(FileExistsError):store.write_export(target['token'],'001_game.png',content)
            with self.assertRaises(ValueError):store.write_export(target['token'],'../outside.png',content)
            self.assertEqual((Path(target['path'])/'PNG'/'001_game.png').read_bytes(),b'example')
            for kind in ['png','jpg','gtzip','psd']:
                name=f'01 - Girls - Huntington vs Jackson.{kind}'
                store.write_export(target['token'],name,content)
                self.assertEqual((Path(target['path'])/kind.upper()/name).read_bytes(),b'example')
            for name in ['PNG/other.png',r'PNG\other.png','..\\other.png','bad:name.png','game.exe',' game.png']:
                with self.assertRaises(ValueError):store.write_export(target['token'],name,content)
            self.assertFalse(any(p.is_file() for p in Path(target['path']).iterdir()))
            store.end_export(target['token'])
            with self.assertRaises(ValueError):store.write_export(target['token'],'002_game.png',content)

    def test_folder_collisions_and_reserved_names(self):
        with tempfile.TemporaryDirectory() as root:
            store=BatchStore(Path(root)/'batches')
            (Path(root)/'Week 1').write_text('existing file')
            (Path(root)/'Week 1 (2)').mkdir()
            target=store.begin_export(root,'Week 1')
            self.assertEqual(Path(target['path']).name,'Week 1 (3)')
            self.assertEqual((Path(root)/'Week 1').read_text(),'existing file')
            self.assertEqual(Path(store.begin_export(root,'CON')['path']).name,'Matchups - CON')
            self.assertEqual(Path(store.begin_export(root,'../')['path']).name,'Matchups')


if __name__=='__main__':unittest.main()
