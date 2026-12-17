// Business profile card on the admin customer page (certificates and contacts), and the approve and reject
// controls (_CertificateReview) and certificate history on the card and the Tax exemptions list.
// Everything here posts by AJAX because the card sits inside the core customer form.
(function ($) {
    'use strict';

    function token() {
        return $('input[name="__RequestVerificationToken"]').first().val();
    }

    function showErrors($target, errors) {
        $target.text((errors || []).join(' '));
    }

    function load($container) {
        return $.ajax({ url: $container.data('url'), cache: false }).done(function (html) {
            $container.html(html);
        });
    }

    // nopCommerce's own "Is tax exempt" checkbox is on the same page. If we changed the flag server-side,
    // mirror it here, or clicking Save afterwards would write the stale value back.
    function syncTaxExempt(isTaxExempt) {
        if (typeof isTaxExempt === 'boolean')
            $('#IsTaxExempt').prop('checked', isTaxExempt);
    }

    // Same for the admin comment a review without email adds a line to
    function syncAdminComment(adminComment) {
        if (typeof adminComment === 'string')
            $('#AdminComment').val(adminComment);
    }

    var notifyKey = 'customer-profile.notify';

    function notify(message) {
        if (message && typeof displayBarNotification === 'function')
            displayBarNotification(message, 0, 4000);
    }

    // Approve or reject a pending certificate. On the card the certificate list reloads in place; on a list page
    // the page reloads (same filter and page) and shows the message once it has.
    function review($button, postData) {
        var $review = $button.closest('.cp-cert-review');
        var $error = $review.find('.cp-cert-error');
        var $certificates = $button.closest('#cp-certificates');
        postData.id = $button.data('id');
        postData.note = $review.find('.cp-cert-note').val();
        postData.emailCustomer = $review.find('.cp-cert-email').is(':checked');
        addAntiForgeryToken(postData);
        var $buttons = $review.find('button').prop('disabled', true);
        $.post($button.data('url'), postData)
            .done(function (result) {
                if (!result.success) {
                    showErrors($error, result.errors);
                    $buttons.prop('disabled', false);
                    return;
                }
                if ($certificates.length) {
                    syncTaxExempt(result.isTaxExempt);
                    syncAdminComment(result.adminComment);
                    load($certificates);
                    notify(result.message);
                    return;
                }
                try { sessionStorage.setItem(notifyKey, result.message || ''); } catch (e) { }
                window.location.reload();
            })
            .fail(function (xhr) {
                showErrors($error, [xhr.status + ' ' + xhr.statusText]);
                $buttons.prop('disabled', false);
            });
    }

    $(document).on('click', '.cp-cert-approve', function () {
        var $review = $(this).closest('.cp-cert-review');
        review($(this), {
            exemptionReasonId: $review.find('.cp-cert-approve-reason').val(),
            expiresOn: $review.find('.cp-cert-approve-date').val(),
            issuingState: $review.find('.cp-cert-approve-state').val()
        });
    });

    $(document).on('click', '.cp-cert-reject', function () {
        review($(this), {});
    });

    // The controls sit inside other forms (the bulk-action form, the core customer form): Enter in a note or date
    // would submit those, e.g. start a bulk grace period, instead of reviewing
    $(document).on('keydown', '.cp-cert-review input', function (e) {
        if (e.key === 'Enter')
            e.preventDefault();
    });

    // Tax exemptions list: Review and History open a row below the customer. History loads on its first opening.
    $(document).on('click', '.cp-review-toggle, .cp-history-toggle', function () {
        var $toggle = $(this);
        var $row = $('#' + $toggle.attr('aria-controls'));
        var open = $row.prop('hidden');
        $row.prop('hidden', !open);
        $toggle.attr('aria-expanded', open)
            .find('i').toggleClass('fa-chevron-down', !open).toggleClass('fa-chevron-up', open);

        var $history = $row.find('.cp-history[data-url]');
        if (open && $history.length && !$history.data('loaded')) {
            $history.data('loaded', true);
            load($history).fail(function (xhr) {
                $history.data('loaded', false).text(xhr.status + ' ' + xhr.statusText);
            });
        }
    });

    $(function () {
        try {
            var message = sessionStorage.getItem(notifyKey);
            if (message !== null) {
                sessionStorage.removeItem(notifyKey);
                notify(message);
            }
        } catch (e) { }

        var $certificates = $('#cp-certificates');
        var $contacts = $('#cp-contacts');
        if (!$certificates.length)
            return;

        var certificatesLoaded = load($certificates);
        load($contacts);

        // Review links from the tax exemption lists land here: open the card for this visit only (the admin's
        // saved collapse preference is left alone) and scroll to the certificates once they have loaded
        if (window.location.hash === '#cp-certificates') {
            $certificates.closest('.card.collapsed-card').removeClass('collapsed-card')
                .find('.card-tools .toggle-icon').removeClass('fa-plus').addClass('fa-minus');
            certificatesLoaded.always(function () {
                $certificates[0].scrollIntoView({ block: 'start' });
            });
        }

        // ---- Certificates ----

        $('#cp-cert-upload-btn').on('click', function () {
            var $btn = $(this);
            var file = $('#cp-cert-file')[0].files[0];
            var $error = $('#cp-cert-upload-error');
            if (file && file.size > $btn.data('max-bytes')) {
                showErrors($error, [$btn.data('too-large')]);
                return;
            }
            var data = new FormData();
            data.append('customerId', $certificates.data('customer-id'));
            if (file)
                data.append('file', file);
            data.append('exemptionReasonId', $('#cp-cert-reason').val());
            data.append('expiresOn', $('#cp-cert-expires').val());
            data.append('issuingState', $('#cp-cert-state').val());
            data.append('__RequestVerificationToken', token());

            $btn.prop('disabled', true);
            $.ajax({ url: $btn.data('url'), type: 'POST', data: data, processData: false, contentType: false })
                .done(function (result) {
                    if (!result.success) {
                        showErrors($error, result.errors);
                        return;
                    }
                    showErrors($error, []);
                    $('#cp-cert-file, #cp-cert-expires, #cp-cert-state').val('');
                    $('#cp-cert-reason').val('0');
                    syncTaxExempt(result.isTaxExempt);
                    load($certificates);
                })
                .fail(function (xhr) { showErrors($error, [xhr.status + ' ' + xhr.statusText]); })
                .always(function () { $btn.prop('disabled', false); });
        });

        // ---- Contacts ----

        var $form = $('#cp-contact-form');
        var $title = $('#cp-contact-form-title');

        // True while the contact form holds an edit or a new contact that hasn't been saved
        var contactDirty = false;
        $form.on('input change', 'input', function () { contactDirty = true; });

        function resetContactForm() {
            contactDirty = false;
            $('#cp-contact-id').val('0');
            $('#cp-contact-name, #cp-contact-email, #cp-contact-title').val('');
            $('#cp-contact-active').prop('checked', true);
            $('.cp-contact-category').prop('checked', false);
            $title.text($title.data('add'));
            showErrors($('#cp-contact-error'), []);
        }

        $contacts.on('click', '.cp-contact-edit', function () {
            var c = $(this).data();
            $('#cp-contact-id').val(c.id);
            $('#cp-contact-name').val(c.name);
            $('#cp-contact-email').val(c.email);
            $('#cp-contact-title').val(c.title);
            $('#cp-contact-active').prop('checked', c.active === true || c.active === 'True');
            $('.cp-contact-category').each(function () {
                $(this).prop('checked', (c.categories & parseInt(this.value, 10)) !== 0);
            });
            $title.text($title.data('edit'));
            contactDirty = true;
            $('html, body').animate({ scrollTop: $form.offset().top - 80 }, 200);
        });

        $contacts.on('click', '.cp-contact-delete', function () {
            if (!window.confirm($(this).data('confirm')))
                return;
            var postData = { id: $(this).data('id'), customerId: $(this).data('customer-id') };
            addAntiForgeryToken(postData);
            $.post($(this).data('url'), postData).done(function () {
                load($contacts);
                resetContactForm();
            });
        });

        $('#cp-contact-cancel').on('click', resetContactForm);

        function saveContact() {
            var $error = $('#cp-contact-error');
            // One combined flags value rather than a repeated Categories field: something between the browser and
            // the store (seen on staging) kept only the first of the repeated values
            var categories = 0;
            $('.cp-contact-category:checked').each(function () { categories |= parseInt(this.value, 10); });
            var postData = {
                customerId: $contacts.data('customer-id'),
                Id: $('#cp-contact-id').val(),
                Name: $('#cp-contact-name').val(),
                Email: $('#cp-contact-email').val(),
                Title: $('#cp-contact-title').val(),
                Active: $('#cp-contact-active').is(':checked'),
                Categories: categories
            };
            addAntiForgeryToken(postData);
            return $.ajax({ url: $form.data('url'), type: 'POST', data: postData, traditional: true })
                .then(function (result) {
                    if (!result.success) {
                        showErrors($error, result.errors);
                        return $.Deferred().reject().promise();
                    }
                    resetContactForm();
                    load($contacts);
                    return result;
                }, function (xhr) {
                    showErrors($error, [xhr.status + ' ' + xhr.statusText]);
                });
        }

        $('#cp-contact-save').on('click', function () {
            var $btn = $(this).prop('disabled', true);
            saveContact().always(function () { $btn.prop('disabled', false); });
        });

        // The contact form has its own Save button, but it's easy to edit a contact and press the page's Save
        // instead, which would silently drop the edit. Save the contact first, then let the page submit.
        var $pageForm = $contacts.closest('form');
        var resubmitting = false;
        $pageForm.on('submit', function (e) {
            if (resubmitting || !contactDirty || !$('#cp-contact-form').length)
                return;
            // A new contact left blank is not an edit
            if ($('#cp-contact-id').val() === '0' && !$('#cp-contact-name').val() && !$('#cp-contact-email').val())
                return;

            e.preventDefault();
            var submitter = e.originalEvent && e.originalEvent.submitter;
            saveContact().done(function () {
                resubmitting = true;
                // requestSubmit keeps the clicked button's name, so "Save and continue" still continues
                if (submitter && $pageForm[0].requestSubmit)
                    $pageForm[0].requestSubmit(submitter);
                else
                    $pageForm[0].submit();
            }).fail(function () {
                $('html, body').animate({ scrollTop: $form.offset().top - 80 }, 200);
            });
        });
    });
})(jQuery);
