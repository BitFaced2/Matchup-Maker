// Run through Photoshop's DoJavaScriptFile after tools/review_psd.py.
// Only documents opened here are closed; existing user documents are untouched.
(function () {
    var root = File($.fileName).parent.parent;
    var folder = Folder(root.fsName + '/exports/psd');
    var files = folder.getFiles('*.psd');
    var oldDialogs = app.displayDialogs, oldUnits = app.preferences.rulerUnits;
    var report = [], doc = null;
    try {
        app.displayDialogs = DialogModes.NO;
        app.preferences.rulerUnits = Units.PIXELS;
        for (var i = 0; i < files.length; i++) {
            doc = app.open(files[i]);
            if (doc.layers[doc.layers.length - 1].name !== 'Background') throw new Error('Background must be the bottom layer: ' + files[i].name);
            var textCount = 0;
            for (var j = 0; j < doc.artLayers.length; j++) {
                var layer = doc.artLayers[j];
                if (layer.kind === LayerKind.TEXT) {
                    textCount++;
                    // Force Photoshop to regenerate native type, not just use cached pixels.
                    var content = layer.textItem.contents;
                    layer.textItem.contents = content + ' ';
                    layer.textItem.contents = content;
                }
            }
            var png = new File(folder.fsName + '/' + files[i].name.replace(/\.psd$/i, '-photoshop.png'));
            doc.saveAs(png, new PNGSaveOptions(), true, Extension.LOWERCASE);
            report.push(files[i].name + '\t' + doc.width.as('px') + 'x' + doc.height.as('px') + '\t' + doc.artLayers.length + ' layers\t' + textCount + ' editable text layers');
            doc.close(SaveOptions.DONOTSAVECHANGES);doc = null;
        }
    } finally {
        if (doc) doc.close(SaveOptions.DONOTSAVECHANGES);
        app.displayDialogs = oldDialogs;
        app.preferences.rulerUnits = oldUnits;
    }
    var result = new File(folder.fsName + '/photoshop-validation.txt');
    result.open('w');result.write(report.join('\n'));result.close();
    return report.join('\n');
})();
