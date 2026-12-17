// Downloads card on the admin product page. Everything posts by AJAX because the card sits inside the core product form.
(function ($) {
    'use strict';

    function token() {
        return $('input[name="__RequestVerificationToken"]').first().val();
    }

    $(function () {
        var $files = $('#pd-files');
        if (!$files.length)
            return;
        var productId = $files.data('product-id');

        function load() {
            return $.ajax({ url: $files.data('url'), cache: false }).done(function (html) { $files.html(html); });
        }

        function post(url, data) {
            data.productId = productId;
            data.__RequestVerificationToken = token();
            return $.post(url, data);
        }

        load();

        // One request per file: on this store only the first of a repeated form field arrives
        $('#pd-upload-btn').on('click', function () {
            var $btn = $(this);
            var $status = $('#pd-upload-status').removeClass('text-danger').text('');
            var files = Array.prototype.slice.call($('#pd-upload-files')[0].files);
            if (!files.length) {
                $status.addClass('text-danger').text('Choose one or more files.');
                return;
            }

            var errors = [];
            var done = 0;
            var count = files.length;
            $btn.prop('disabled', true);

            function next() {
                var file = files.shift();
                if (!file) {
                    $btn.prop('disabled', false);
                    $status.toggleClass('text-danger', errors.length > 0)
                        .text(done + ' uploaded.' + (errors.length ? ' ' + errors.join(' ') : ''));
                    if (!errors.length)
                        $('#pd-upload-files, #pd-upload-title').val('');
                    load();
                    return;
                }
                if (file.size > $btn.data('max-bytes')) {
                    errors.push(file.name + ' is larger than ' + $btn.data('max-mb') + ' MB.');
                    next();
                    return;
                }
                $status.text('Uploading ' + file.name + '...');
                var data = new FormData();
                data.append('productId', productId);
                data.append('file', file);
                // One title for several files would label them all the same; each then takes its file name
                data.append('title', count === 1 ? $('#pd-upload-title').val() : '');
                data.append('__RequestVerificationToken', token());
                $.ajax({ url: $btn.data('url'), type: 'POST', data: data, processData: false, contentType: false })
                    .done(function (result) {
                        if (result.success)
                            done++;
                        else
                            errors.push(result.error);
                    })
                    .fail(function (xhr) { errors.push(file.name + ': ' + xhr.status + ' ' + xhr.statusText); })
                    .always(next);
            }

            next();
        });

        $files.on('click', '.pd-unlink', function () {
            post($(this).data('url'), { fileId: $(this).data('file-id') }).always(load);
        });

        $files.on('change', '.pd-order', function () {
            post($(this).data('url'), { fileId: $(this).data('file-id'), displayOrder: $(this).val() }).always(load);
        });

        // The page's Enter key would submit the core product form
        $files.on('keydown', '.pd-order', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                $(this).trigger('change');
            }
        });

        var $search = $('#pd-search');
        var $results = $('#pd-search-results');
        var timer;
        $search.on('keydown', function (e) {
            if (e.key === 'Enter')
                e.preventDefault();
        });
        $search.on('input', function () {
            clearTimeout(timer);
            var term = $search.val();
            if (term.length < 2) {
                $results.empty();
                return;
            }
            timer = setTimeout(function () {
                $.getJSON($search.data('url'), { term: term }).done(function (rows) {
                    $results.empty();
                    if (!rows.length)
                        $results.append($('<li class="text-muted">').text('No files match.'));
                    rows.forEach(function (row) {
                        var $add = $('<button type="button" class="btn btn-default btn-sm mr-2">').text('Add').on('click', function () {
                            $add.prop('disabled', true);
                            post($search.data('link-url'), { fileId: row.id }).done(function (result) {
                                if (result.success)
                                    $add.text('Added');
                                else
                                    $add.prop('disabled', false).text(result.error || 'Failed');
                                load();
                            }).fail(function () { $add.prop('disabled', false).text('Failed, try again'); });
                        });
                        $results.append($('<li class="mb-1">').append($add)
                            .append($('<span>').text(row.title + ' (' + row.fileName + ', on ' + row.products + ' product' + (row.products === 1 ? '' : 's') + ')')));
                    });
                });
            }, 250);
        });
    });
})(jQuery);
