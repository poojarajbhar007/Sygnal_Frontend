import { Component, Input, OnInit, SimpleChanges } from '@angular/core';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import moment from "moment";
import { Constants } from 'src/shared/constants/constant';
import { ClientTypes } from 'src/shared/constants/constant';

@Component({
    selector: 'client-basic-header-directive',
    templateUrl: './client-basic-header.component.html',
    styleUrls: ['./client-basic-header.component.scss']
})
export class ClientBasicHeaderComponent implements OnInit {

    @Input() clientId = 0;
    @Input() userId = 0;
    @Input() isLoginEnableToggleDisabled: boolean = true;
    @Input() isClientStatusToggleDisabled: boolean = true;

    public clientHeaderObj = {};
    public isClientStatusChecked : boolean;
    public isLoginEnableChecked: boolean;
    public clientData: any;
    public imageUrl: string = "../../assets/images/default-user.jpg";
    public gender;
    public age: any;
    public genderArr = [{name: 'Male', value: 1}, {name: 'Female', value: 2},{name: 'Others', value: 3}, {name: 'Unknown', value: 4}];
    public today =  moment(new Date()).format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE).split('-')
    public currentYear = this.today[0];
    public clientType = ClientTypes;

    constructor(private blockUIService: UILoaderService
        , private configs: Configuration
        , private _dataService: DataService
        , private notificationService: NotificationHandlerService
    ) {
    }

    ngOnInit(): void {
        this.getDetails();
    }

    ngOnChanges(changes: SimpleChanges) {
        // trigger when changed
        if (changes['clientId'] && !changes['clientId'].firstChange && this.clientId > 0) {
            this.getDetails();            
        }
    }

    getDetails() {
        if (this.clientId != 0) {
            this.getClientHeaderDetailsByClientId();
        }
        else {
            this.getClientHeaderDetailsByUserId()
        }
    }
    
    public getClientHeaderDetailsByClientId() {
        const url: string = this.configs.clientController + this.configs.getClientDetailsByClientId;
        var clientId: number = this.clientId;
        this._dataService.getAllByGet<any>(url, { clientId })
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.clientData = data.returnObject;
                        if (this.clientData.imageUrl != null) {
                            this.imageUrl = this.clientData.imageUrl;
                        }
                        this.isClientStatusChecked = this.clientData.clientStatus;
                        this.isLoginEnableChecked = this.clientData.loginEnable;
                        this.gender = this.clientData.genderId > 0 ? this.genderArr.filter(elm => elm.value == this.clientData.genderId) : 'N/A';
                        this.age = this.clientData.dateOfBirth ? (parseInt(this.currentYear) - parseInt(moment(this.clientData.dateOfBirth).format('YYYY'))) : 'N/A';
                    }
                    else {
                        this.notificationService.error(null);
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            })
    }

    getClientHeaderDetailsByUserId() {
        if (this.userId > 0) {
            this.blockUIService.startBlockUILoader();
            const url = this.configs.clientController + 'GetClientHeaderDetailsByUserId';
            const params: any = { 'userId': this.userId };
            this._dataService.getAllByGet<any>(url, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data != null) {
                        if (!data.isError) {
                            this.clientHeaderObj = data.returnObject;
                            this.clientHeaderObj['imageUrl'] = this.clientHeaderObj['imageUrl'] !== null && this.clientHeaderObj['imageUrl'] != '' ? this.clientHeaderObj['imageUrl'] : '../../../../assets/images/user-profile.jpg';
                        }
                        else {
                            this.notificationService.error(data.messages[0].description);
                        }
                    }
                }, error => () => { console.log('error'); this.notificationService.error(null); });
        }
    }

    public toggleClientStatus(event) {
        this.isClientStatusChecked = event.checked;
        this.updateClientDetails();
    }

    public toggleIsLoginEnabled(event) {
        this.isLoginEnableChecked = event.checked;
        this.updateClientDetails();
    }

    public updateClientDetails() {
        const url: string = this.configs.clientController + this.configs.updateClientDetails;
        var object: any = { id: this.clientId, clientStatus: this.isClientStatusChecked, loginEnable: this.isLoginEnableChecked };
        this._dataService.add<any>(url, object)
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.notificationService.sucess();
                        this.isClientStatusChecked = data.returnObject.clientStatus;
                        this.isLoginEnableChecked = data.returnObject.loginEnable;
                    }
                    else {
                        this.notificationService.error(null);
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            })
    }
}
