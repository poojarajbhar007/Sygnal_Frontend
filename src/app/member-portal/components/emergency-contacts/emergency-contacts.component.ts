import { OnInit, Component, Input, SimpleChanges } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import * as _ from 'underscore';
import { UntypedFormControl } from '@angular/forms';
import { ReferenceDataTypes, IReferenceData } from '../../../../shared/models/reference-data.model';
import { LookupDetails } from '../../../../shared/models/lookup-model-general';

@Component({
    selector: 'emergency-contacts-shared',
    templateUrl: './emergency-contacts.component.html'
})

export class EmergencyContactsSharedComponent implements OnInit {

    public supportRequestId: number;
    public relationships: LookupDetails[];

    @Input('formGroup') emergencyContactForm: any;
    @Input('emergencyContactList') emergencyContactList: any;
    @Input('isView') isView: any;
    @Input('referenceData') referenceData: any;

    constructor(private route: ActivatedRoute) {        
    }

    ngOnInit(): void {
        var routingData = this.route.snapshot.data['referenceData'];
        var accountInfoRefData = routingData ? routingData['returnObject'] : null;

        if (accountInfoRefData && accountInfoRefData !== null) {
            this.relationships = _.sortBy(_.where(accountInfoRefData, { typeId: ReferenceDataTypes.RELATIONSHIPS }) as IReferenceData[], 'name');
        }
        if (this.isView == 1)
            this.emergencyContactForm.disable();

    }

    ngOnChanges(changes: SimpleChanges) {

        if (changes['referenceData']) {
            var routingData = this.route.snapshot.data['referenceData'];
            var accountInfoRefData = routingData ? routingData['returnObject'] : null;

            if (accountInfoRefData == null && !_.isEmpty(this.referenceData)) {
                this.relationships = this.referenceData;
            }
        }
        if (changes['emergencyContactList']) {
            this.formEmergencyContacts();
        }
        if (changes['isView']) {
            if (this.isView == 1)
                this.emergencyContactForm.disable();
        }
    }

    formEmergencyContacts() {
        if (!_.isEmpty(this.emergencyContactList)) {

            var contacts: any[] = this.emergencyContactList;
            this.emergencyContactList = [];
            this.bindValuesToExistingEmergencyContacts(contacts);
        }
        else
            this.addEmergencyContact();
    }

    bindValuesToExistingEmergencyContacts(data: any) {
        _.each(data, function (contact, i) {
            this.emergencyContactList?.push({ emergencyContactId: contact.emergencyContactId, isNew: false });
            this.addControls(contact.emergencyContactId);
            this.updteControls(contact);
        }, this);
    }

    addControls(controlId) {
        this.emergencyContactForm.addControl('name_' + controlId, new UntypedFormControl({ value: '', disabled: false }));
        this.emergencyContactForm.addControl('contact_no_' + controlId, new UntypedFormControl({ value: '', disabled: false }));
        this.emergencyContactForm.addControl('client_relationship_' + controlId, new UntypedFormControl({ value: '', disabled: false }));
    }

    updteControls(contact: any) {
        this.emergencyContactForm.get('name_' + contact.emergencyContactId).patchValue(contact.name);
        this.emergencyContactForm.get('contact_no_' + contact.emergencyContactId).patchValue(contact.contactNo);
        this.emergencyContactForm.get('client_relationship_' + contact.emergencyContactId).patchValue(contact.relationshipId);

    }

    addEmergencyContact() {
        var maxContact = { emergencyContactId: 0, isNew: true };
        if (!_.isEmpty(this.emergencyContactList) && this.emergencyContactList.length != 0)
            maxContact = _.max(this.emergencyContactList, function (o) { return o.emergencyContactId; });
        else
            this.emergencyContactList = [];
        var nextContactId = maxContact?.emergencyContactId + 1;
        this.addControls(nextContactId);
        this.emergencyContactList?.push({ emergencyContactId: nextContactId, isNew: true });
    }

    bindDataToBeSaved(saveData?: any) {
        var obj = {};
        var contactList = [];
        var saveData = this.emergencyContactForm.getRawValue();

        _.each(this.emergencyContactList, function (controlName, i) {
            var obj = {
                'emergencyContactId': controlName.emergencyContactId,
                'name': saveData['name_' + controlName.emergencyContactId],
                'contactNo': saveData['contact_no_' + controlName.emergencyContactId],
                'relationshipId': saveData['client_relationship_' + controlName.emergencyContactId] ? saveData['client_relationship_' + controlName.emergencyContactId] : null,
                'isNew': controlName.isNew,
                'otherInformation': saveData['further_info']
            };
            contactList.push(obj);

        }, this);
        return contactList;
    }

    deleteEmergencyContactDetails(emrgencyContact: any) {

        this.emergencyContactList = _.reject(this.emergencyContactList, function (d) { return d.emergencyContactId === emrgencyContact.emergencyContactId; });

        this.emergencyContactForm.removeControl('name_' + emrgencyContact.emergencyContactId);
        this.emergencyContactForm.removeControl('contact_no_' + emrgencyContact.emergencyContactId);
        this.emergencyContactForm.removeControl('client_relationship_' + emrgencyContact.emergencyContactId);

    }
}