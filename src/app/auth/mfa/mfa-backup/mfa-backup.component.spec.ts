import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MfaBackupComponent } from './mfa-backup.component';

describe('MfaBackupComponent', () => {
  let component: MfaBackupComponent;
  let fixture: ComponentFixture<MfaBackupComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [MfaBackupComponent]
    });
    fixture = TestBed.createComponent(MfaBackupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
