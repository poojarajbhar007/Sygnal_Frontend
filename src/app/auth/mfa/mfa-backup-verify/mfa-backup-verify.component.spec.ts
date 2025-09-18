import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MfaBackupVerifyComponent } from './mfa-backup-verify.component';

describe('MfaBackupVerifyComponent', () => {
  let component: MfaBackupVerifyComponent;
  let fixture: ComponentFixture<MfaBackupVerifyComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [MfaBackupVerifyComponent]
    });
    fixture = TestBed.createComponent(MfaBackupVerifyComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
