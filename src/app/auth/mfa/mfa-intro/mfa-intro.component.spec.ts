import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MfaIntroComponent } from './mfa-intro.component';

describe('MfaIntroComponent', () => {
  let component: MfaIntroComponent;
  let fixture: ComponentFixture<MfaIntroComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [MfaIntroComponent]
    });
    fixture = TestBed.createComponent(MfaIntroComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
